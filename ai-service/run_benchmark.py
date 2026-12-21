
import sys
from dataclasses import dataclass
from pathlib import Path
from statistics import mean, median

ROOT = Path(__file__).resolve().parents[1]
AI_FOLDER = Path(__file__).resolve().parent
sys.path.insert(0, str(AI_FOLDER))

from ai_service import AIService, AnalysisError
from schemas.models import AIAnalysisResult, AnalysisInput


@dataclass(frozen=True)
class BenchmarkCase:
    candidate: str
    cv: str
    offer: str
    rubric: str
    offer_title: str
    expected_score: float | None = None


CASES = (
    BenchmarkCase(
        "Yassine Ben Ali",
        "data/cv_01_yassine_benali.pdf",
        "data/offre_01_java_abc_technologie.txt",
        "data/rubrics/offre_01_java.json",
        "Stage développeur Java",
        expected_score=74,
    ),
    BenchmarkCase(
        "Mariem Jlassi",
        "data/cv_02_mariem_jlassi.pdf",
        "data/offre_01_java_abc_technologie.txt",
        "data/rubrics/offre_01_java.json",
        "Stage développeur Java",
    ),
    BenchmarkCase(
        "Omar Trabelsi",
        "data/cv_03_omar_trabelsi.pdf",
        "data/offre_02_web_react.txt",
        "data/rubrics/offre_02_react.json",
        "Stage développeur React",
    ),
    BenchmarkCase(
        "Ines Mansouri",
        "data/cv_04_ines_mansouri.pdf",
        "data/offre_03_data_python.txt",
        "data/rubrics/offre_03_data.json",
        "Stage Data Python",
    ),
    BenchmarkCase(
        "Karim Dridi",
        "data/cv_05_karim_dridi.pdf",
        "data/offre_01_java_abc_technologie.txt",
        "data/rubrics/offre_01_java.json",
        "Stage développeur Java",
    ),
    BenchmarkCase(
        "Nour Benyoussef",
        "data/cv_06_nour_benyoussef.pdf",
        "data/offre_01_java_abc_technologie.txt",
        "data/rubrics/offre_01_java.json",
        "Stage développeur Java",
    ),
)


def build_report() -> str:
    results: list[tuple[BenchmarkCase, AIAnalysisResult]] = []
    service = AIService()

    for case in CASES:
        result = service.analyze(
            AnalysisInput(
                cv_path=ROOT / case.cv,
                offer_path=ROOT / case.offer,
                rubric_path=ROOT / case.rubric,
                candidate_name=case.candidate,
                offer_title=case.offer_title,
            )
        )

        if result.latency_ms >= 240_000:
            raise RuntimeError(
                f"La latence de {case.candidate} dépasse les 240 secondes."
            )

        if (
            case.expected_score is not None
            and result.score_total != case.expected_score
        ):
            raise RuntimeError(
                f"Score de référence incorrect pour {case.candidate}: "
                f"{result.score_total}/100 au lieu de {case.expected_score}/100."
            )

        results.append((case, result))

    try:
        service.analyze(
            AnalysisInput(
                cv_path=ROOT / "data/cv_vide_test.pdf",
                offer_path=ROOT / "data/offre_01_java_abc_technologie.txt",
                rubric_path=ROOT / "data/rubrics/offre_01_java.json",
                candidate_name="CV vide de test",
                offer_title="Stage développeur Java",
            )
        )
    except AnalysisError:
        empty_cv_status = "Erreur contrôlée"
    else:
        raise RuntimeError("Le CV PDF vide aurait dû être rejeté.")

    unrelated_result = service.analyze(
        AnalysisInput(
            cv_path=ROOT / "data/cv_inapproprie_test.pdf",
            offer_path=ROOT / "data/offre_03_data_python.txt",
            rubric_path=ROOT / "data/rubrics/offre_03_data.json",
            candidate_name="CV sans rapport",
            offer_title="Stage Data Python",
        )
    )

    if unrelated_result.score_total != 0:
        raise RuntimeError(
            "Le CV sans rapport ne produit pas le score limite attendu de 0/100."
        )

    scores = [result.score_total for _, result in results]
    latencies = [result.latency_ms for _, result in results]

    gold_results = [
        result
        for case, result in results
        if case.expected_score is not None
    ]

    gold_matches = sum(
        result.score_total == case.expected_score
        for case, result in results
        if case.expected_score is not None
    )

    rows = [
        "| Candidat | Offre / grille | Score /100 | Similarité TF-IDF | Latence (ms) | Validation Pydantic |",
        "|---|---|---:|---:|---:|---|",
    ]

    for case, result in results:
        rows.append(
            f"| {case.candidate} | {case.offer_title} | "
            f"{result.score_total:.0f} | {result.similarity_score:.4f} | "
            f"{result.latency_ms:.2f} | Valide |"
        )

    gold_rate = f"{gold_matches}/{len(gold_results)}"

    return "\n".join(
        [
            "# Benchmark IA StageFlow",
            "",
            "## Périmètre et méthode",
            "",
            (
                "Benchmark local du moteur sémantique Ollama avec citations vérifiées. "
                "Les six CV du dépôt sont fictifs; aucune donnée de candidat réel n'est utilisée."
            ),
            (
                "Chaque mesure correspond à une analyse dans le processus courant. "
                "La latence inclut l'inférence locale et doit rester sous le délai Ollama de 240 secondes. "
                "Elle dépend fortement du matériel et du chargement initial du modèle."
            ),
            (
                "Le seul score de référence fourni par le dossier pédagogique est celui de "
                "Yassine (74/100); les cinq autres scores sont des sorties de grille, pas "
                "des vérités terrain."
            ),
            "",
            "## Résultats",
            "",
            *rows,
            "",
            "## Mesures et contrôle qualité",
            "",
            f"- Échantillons exécutés : {len(results)}/{len(CASES)}.",
            f"- Résultats validés par le schéma Pydantic : {len(results)}/{len(CASES)}.",
            (
                f"- Correspondance avec le score de référence disponible : {gold_rate} "
                "(Yassine : 74/100)."
            ),
            f"- Score moyen calculé : {mean(scores):.2f}/100.",
            (
                f"- Latence moyenne / médiane / maximale : "
                f"{mean(latencies):.2f} / {median(latencies):.2f} / "
                f"{max(latencies):.2f} ms."
            ),
            (
                "- Similarité TF-IDF : proximité textuelle, pas une probabilité ni une "
                "mesure de précision."
            ),
            (
                "- Aucun score de précision statistique n'est revendiqué : cinq cas ne "
                "disposent pas de vérité terrain validée."
            ),
            (
                "- Le critère de durée de la grille Java reste non attribué tant que "
                "l'entreprise n'a pas défini de seuil."
            ),
            "",
            "## Cas limites",
            "",
            f"- CV PDF vide : {empty_cv_status}; l'API renvoie HTTP 422.",
            (
                f"- CV hors sujet : score indicatif {unrelated_result.score_total:.0f}/100 "
                "sur la grille Data, résultat validé par Pydantic."
            ),
            (
                "- Ces résultats ne prennent aucune décision de recrutement; la vérification "
                "humaine reste nécessaire."
            ),
            "",
        ]
    )


def main() -> None:
    report = build_report()
    report_path = ROOT / "docs" / "ai_benchmark.md"
    report_path.write_text(report, encoding="utf-8")
    print(report)
    print(f"\nRapport enregistré : {report_path}")


if __name__ == "__main__":
    main()
