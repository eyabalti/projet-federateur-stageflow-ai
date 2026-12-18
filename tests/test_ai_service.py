from pathlib import Path

import pytest
from pydantic import ValidationError

from ai_service import AIService, AnalysisError, repair_spaced_pdf_text
from schemas.models import AIAnalysisResult, AnalysisInput, CriterionResult


ROOT = Path(__file__).resolve().parents[1]


def test_repair_spaced_pdf_text_rebuilds_character_spaced_words() -> None:
    extracted = "P r o f i l e\nJ a v a\nS p r i n g B o o t\nS Q L"

    assert repair_spaced_pdf_text(extracted) == "Profile\nJava\nSpring Boot\nSQL"


def test_yassine_matches_pedagogical_reference_score() -> None:
    result = AIService().analyze(
        AnalysisInput(
            cv_path=ROOT / "data/cv_01_yassine_benali.pdf",
            offer_path=ROOT / "data/offre_01_java_abc_technologie.txt",
            rubric_path=ROOT / "data/rubrics/offre_01_java.json",
            candidate_name="Yassine Ben Ali",
            offer_title="Stage développeur Java",
        )
    )

    assert isinstance(result, AIAnalysisResult)
    assert result.score_competences == 45
    assert result.score_experiences == 15
    assert result.score_projets == 9
    assert result.score_formation == 5
    assert result.score_total == 74
    assert result.competences_manquantes == ["Spring Boot"]


def test_empty_pdf_returns_a_controlled_analysis_error() -> None:
    with pytest.raises(AnalysisError, match="Aucun texte détecté"):
        AIService().analyze(
            AnalysisInput(
                cv_path=ROOT / "data/cv_vide_test.pdf",
                offer_path=ROOT / "data/offre_01_java_abc_technologie.txt",
                rubric_path=ROOT / "data/rubrics/offre_01_java.json",
                candidate_name="CV vide de test",
                offer_title="Stage Java",
            )
        )


def test_stage_seeking_title_is_not_counted_as_a_completed_internship() -> None:
    result = AIService().analyze(
        AnalysisInput(
            cv_path=ROOT / "data/cv_05_karim_dridi.pdf",
            offer_path=ROOT / "data/offre_01_java_abc_technologie.txt",
            rubric_path=ROOT / "data/rubrics/offre_01_java.json",
            candidate_name="Karim Dridi",
            offer_title="Stage développeur Java",
        )
    )

    internship = next(
        detail
        for detail in result.details
        if detail.name == "Stage effectué en entreprise"
    )
    assert internship.awarded_points == 0
    assert result.score_experiences == 5


def test_unrelated_cv_gets_zero_on_data_rubric() -> None:
    result = AIService().analyze(
        AnalysisInput(
            cv_path=ROOT / "data/cv_inapproprie_test.pdf",
            offer_path=ROOT / "data/offre_03_data_python.txt",
            rubric_path=ROOT / "data/rubrics/offre_03_data.json",
            candidate_name="CV sans rapport",
            offer_title="Stage Data Python",
        )
    )

    assert result.score_total == 0
    assert result.similarity_score < 0.1


def test_criterion_rejects_awarded_points_above_its_maximum() -> None:
    with pytest.raises(ValidationError, match="dépassent le maximum"):
        CriterionResult(
            category="projets",
            name="Projet Java",
            max_points=3.0,
            awarded_points=4.0,
            explanation="Test invalide",
        )


def test_analysis_input_rejects_whitespace_only_candidate_name() -> None:
    with pytest.raises(ValidationError, match="nom du candidat"):
        AnalysisInput(
            cv_path=ROOT / "data/cv_01_yassine_benali.pdf",
            offer_path=ROOT / "data/offre_01_java_abc_technologie.txt",
            rubric_path=ROOT / "data/rubrics/offre_01_java.json",
            candidate_name="   ",
            offer_title="Stage Java",
        )
