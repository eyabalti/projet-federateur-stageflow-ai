
import json
import re
import time
import unicodedata

from typing import Any
from pathlib import Path

from pypdf import PdfReader

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from schemas.models import (
    AIAnalysisResult,
    AnalysisInput,
    Category,
    CriterionResult
)


MODEL_VERSION = "StageFlow-AI-1.0"

CATEGORY_MAX = {
    "competences": 60,
    "experiences": 25,
    "projets": 10,
    "formation": 5
}

SECTION_HEADINGS: dict[Category, tuple[str, ...]] = {
    "competences": ("competences techniques", "competences"),
    "experiences": (
        "experience professionnelle",
        "experiences professionnelles",
    ),
    "projets": ("projets realises", "projets"),
    "formation": ("formation", "education"),
}


class AnalysisError(Exception):
    pass


# -------------------------------------------------
# 1. NORMALISATION DU TEXTE
# -------------------------------------------------

def normalize(text: str) -> str:

    text = text.lower()

    text = unicodedata.normalize(
        "NFKD",
        text
    )

    text = "".join(
        char for char in text
        if not unicodedata.combining(char)
    )

    text = text.replace("-", " ")
    text = text.replace("/", " ")

    text = re.sub(
        r"[^a-z0-9+#. ]",
        " ",
        text
    )

    return re.sub(
        r"\s+",
        " ",
        text
    ).strip()


def repair_spaced_pdf_text(text: str) -> str:
    repaired_lines: list[str] = []

    for line in text.splitlines():
        tokens = line.split()
        if (
            len(tokens) >= 3
            and all(len(token) == 1 for token in tokens)
        ):
            if all(token.isalpha() and token.isupper() for token in tokens):
                repaired_lines.append("".join(tokens))
                continue

            rebuilt = tokens[0]
            previous = tokens[0]

            for token in tokens[1:]:
                if token.isalpha() and token.isupper() and previous.isalpha() and previous.islower():
                    rebuilt += " " + token
                else:
                    rebuilt += token
                previous = token

            repaired_lines.append(rebuilt)
        else:
            repaired_lines.append(line)

    return "\n".join(repaired_lines)


# -------------------------------------------------
# 2. LECTURE DES DOCUMENTS PDF ET TXT
# -------------------------------------------------

def extract_text(file_path: Path) -> str:

    path = Path(file_path)

    if not path.exists():

        raise AnalysisError(
            f"Fichier introuvable : {path}"
        )

    extension = path.suffix.lower()

    if extension == ".pdf":

        try:

            reader = PdfReader(str(path))

            if reader.is_encrypted:
                raise AnalysisError(
                    "Le PDF est protégé."
                )

            text = "\n".join(
                page.extract_text() or ""
                for page in reader.pages
            )
            text = repair_spaced_pdf_text(text)

        except AnalysisError:
            raise

        except Exception as error:

            raise AnalysisError(
                f"Impossible de lire le PDF : {error}"
            )

    elif extension == ".txt":

        text = path.read_text(
            encoding="utf-8-sig"
        )

    else:

        raise AnalysisError(
            "Format accepté : PDF ou TXT."
        )

    if not text.strip():

        raise AnalysisError(
            f"Aucun texte détecté dans {path.name}. "
            "Vérifier si le PDF est scanné."
        )

    return text


# -------------------------------------------------
# 3. CHARGEMENT DE LA GRILLE JSON
# -------------------------------------------------

def load_rubric(file_path: Path) -> dict[str, Any]:

    path = Path(file_path)

    if not path.exists():

        raise AnalysisError(
            "Fichier JSON introuvable."
        )

    try:

        rubric = json.loads(
            path.read_text(
                encoding="utf-8-sig"
            )
        )

    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as error:

        raise AnalysisError(
            f"Erreur JSON : {error}"
        )

    if "grid_name" not in rubric:
        raise AnalysisError("grid_name manquant.")

    if "version" not in rubric:
        raise AnalysisError("version manquante.")

    if not isinstance(rubric["version"], int) or rubric["version"] < 1:
        raise AnalysisError("Version JSON invalide.")

    for category, maximum in CATEGORY_MAX.items():

        if category not in rubric:
            raise AnalysisError(
                f"Catégorie absente : {category}"
            )

        rules = rubric[category]

        if not isinstance(rules, list) or not rules:
            raise AnalysisError(
                f"Critères absents : {category}"
            )

        total = 0

        for rule in rules:

            if "name" not in rule or "points" not in rule:
                raise AnalysisError(
                    "Chaque critère doit avoir name et points."
                )

            points = rule["points"]

            if (
                not isinstance(points, (int, float))
                or isinstance(points, bool)
                or points < 0
            ):
                raise AnalysisError(
                    "Valeur de points incorrecte."
                )

            total += points

        if abs(total - maximum) > 0.001:

            raise AnalysisError(
                f"La catégorie {category} doit totaliser "
                f"{maximum} points, pas {total}."
            )

    return rubric


# -------------------------------------------------
# 4. DETECTION D'UNE COMPETENCE
# -------------------------------------------------

def contains_phrase(text: str, phrase: str) -> bool:

    text = normalize(text)

    phrase = normalize(phrase)

    if not phrase:
        return False

    pattern = (
        r"(?<![a-z0-9])"
        + re.escape(phrase).replace(
            r"\ ",
            r"\s+"
        )
        + r"(?![a-z0-9])"
    )

    return re.search(pattern, text) is not None


def extract_section(cv_text: str, category: Category) -> str:
    lines = [normalize(line) for line in cv_text.splitlines()]
    section_start: int | None = None

    for index, line in enumerate(lines):
        heading = next(
            (
                section
                for section, labels in SECTION_HEADINGS.items()
                if any(line == label for label in labels)
            ),
            None,
        )

        if section_start is None:
            if heading == category:
                section_start = index + 1
            continue

        if heading is not None:
            return "\n".join(lines[section_start:index])

    if section_start is not None:
        return "\n".join(lines[section_start:])

    return cv_text


# -------------------------------------------------
# 5. ANALYSE DES COMPETENCES
# -------------------------------------------------

def evaluate_skills(
    cv_text: str,
    rules: list[dict[str, Any]]
) -> tuple[float, list[str], list[str], list[CriterionResult]]:

    score = 0

    present = []

    missing = []

    details = []

    for rule in rules:

        name = rule["name"]

        points = float(rule["points"])

        aliases = rule.get(
            "aliases",
            [name]
        )

        matches = [
            alias for alias in aliases
            if contains_phrase(cv_text, alias)
        ]

        if matches:

            awarded = points

            present.append(name)

        else:

            awarded = 0

            missing.append(name)

        score += awarded

        details.append(

            CriterionResult(

                category="competences",

                name=name,

                max_points=points,

                awarded_points=awarded,

                evidence=matches,

                explanation=(
                    "Compétence détectée."
                    if matches
                    else "Compétence non détectée."
                )
            )
        )

    return score, present, missing, details


# -------------------------------------------------
# 6. ANALYSE DES EXPERIENCES, PROJETS ET FORMATION
# -------------------------------------------------

def evaluate_category(
    cv_text: str,
    category: Category,
    rules: list[dict[str, Any]]
) -> tuple[float, list[CriterionResult]]:

    scoped_text = extract_section(cv_text, category)
    score = 0

    details = []

    for rule in rules:

        points = float(rule["points"])

        keywords = rule.get(
            "keywords",
            []
        )

        matches = [
            keyword for keyword in keywords
            if contains_phrase(scoped_text, keyword)
        ]

        mode = rule.get("match", "any")

        if mode == "any":

            success = len(matches) > 0

        elif mode == "all":

            success = (
                len(keywords) > 0
                and len(matches) == len(keywords)
            )

        else:

            raise AnalysisError(
                f"Mode incorrect : {mode}"
            )

        awarded = points if success else 0

        score += awarded

        details.append(

            CriterionResult(

                category=category,

                name=rule["name"],

                max_points=points,

                awarded_points=awarded,

                evidence=matches,

                explanation=(
                    "Critère détecté."
                    if success
                    else "Critère non détecté."
                )
            )
        )

    return score, details


# -------------------------------------------------
# 7. SIMILARITE TF-IDF
# -------------------------------------------------

def calculate_similarity(cv_text: str, offer_text: str) -> float:

    try:

        vectorizer = TfidfVectorizer()

        matrix = vectorizer.fit_transform([cv_text, offer_text])
        score = cosine_similarity(matrix, matrix)[0, 1]

        return round(float(score), 4)

    except ValueError as error:
        raise AnalysisError(
            "Impossible de calculer la similarité entre le CV et l'offre."
        ) from error


# -------------------------------------------------
# 8. MOTEUR PRINCIPAL
# -------------------------------------------------

class AIService:

    def analyze(self, input_data: AnalysisInput) -> AIAnalysisResult:

        started = time.perf_counter()

        # Lecture des documents
        cv_text = extract_text(input_data.cv_path)

        offer_text = extract_text(input_data.offer_path)

        # Lecture de la grille
        rubric = load_rubric(input_data.rubric_path)

        # Analyse des compétences
        s1, present, missing, d1 = evaluate_skills(
            cv_text,
            rubric["competences"]
        )

        # Analyse des expériences
        s2, d2 = evaluate_category(
            cv_text,
            "experiences",
            rubric["experiences"]
        )

        # Analyse des projets
        s3, d3 = evaluate_category(
            cv_text,
            "projets",
            rubric["projets"]
        )

        # Analyse de la formation
        s4, d4 = evaluate_category(
            cv_text,
            "formation",
            rubric["formation"]
        )

        # Score total
        total = s1 + s2 + s3 + s4

        # Similarité textuelle
        similarity = calculate_similarity(
            cv_text,
            offer_text
        )

        latency = (
            time.perf_counter() - started
        ) * 1000

        return AIAnalysisResult(

            candidate_name=input_data.candidate_name,

            offer_title=input_data.offer_title,

            rubric_name=rubric["grid_name"],

            rubric_version=rubric["version"],

            model_version=MODEL_VERSION,

            score_competences=s1,

            score_experiences=s2,

            score_projets=s3,

            score_formation=s4,

            score_total=total,

            competences_presentes=present,

            competences_manquantes=missing,

            details=d1 + d2 + d3 + d4,

            similarity_score=similarity,

            latency_ms=latency
        )
