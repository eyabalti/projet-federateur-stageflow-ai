import time
from pathlib import Path

from ai_service import (
    calculate_similarity,
    evaluate_rubric_semantically,
    get_model_version,
    load_rubric,
)

ROOT = Path(__file__).resolve().parents[2]


def analyze_text(
    cv_text: str,
    offer_text: str,
    candidate_name: str,
    offer_title: str,
    rubric_path: Path | None = None,
) -> dict:
    started = time.perf_counter()
    rubric_path = rubric_path or ROOT / "data/rubrics/offre_01_java.json"
    rubric = load_rubric(rubric_path)

    scores, present, missing, details = evaluate_rubric_semantically(
        cv_text,
        offer_text,
        rubric,
    )
    score_skills = scores["competences"]
    score_experience = scores["experiences"]
    score_projects = scores["projets"]
    score_education = scores["formation"]

    total = score_skills + score_experience + score_projects + score_education
    similarity = calculate_similarity(cv_text, offer_text)
    latency_ms = int((time.perf_counter() - started) * 1000)

    return {
        "candidate_name": candidate_name,
        "offer_title": offer_title,
        "model_version": get_model_version(),
        "score_total": int(total),
        "score_competences": int(score_skills),
        "score_experiences": int(score_experience),
        "score_projects": int(score_projects),
        "score_formation": int(score_education),
        "competences_communes": present,
        "competences_manquantes": missing,
        "details": [detail.model_dump() for detail in details],
        "message": "Score indicatif : la decision finale appartient au recruteur",
        "similarity_score": similarity,
        "latency_ms": latency_ms,
    }
