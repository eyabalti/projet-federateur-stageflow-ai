from pathlib import Path

import pytest
from ai_service import (
    AIService,
    AnalysisError,
    evaluate_category,
    load_rubric,
    repair_spaced_pdf_text,
)
from pydantic import ValidationError
from schemas.models import AIAnalysisResult, AnalysisInput, CriterionResult

ROOT = Path(__file__).resolve().parents[1]


def test_repair_spaced_pdf_text_rebuilds_character_spaced_words() -> None:
    extracted = "P r o f i l e\nJ a v a\nS p r i n g B o o t\nS Q L"

    assert repair_spaced_pdf_text(extracted) == "Profile\nJava\nSpring Boot\nSQL"


def test_character_spaced_multicolumn_cv_keeps_words_and_scores_categories() -> None:
    extracted = (
        "F o r m a t i o n\n"
        "D i p l o m � e  e n  i n f o r m a t i q u e\n"
        "E x p � r i e n c e\n"
        "S t a g e  d ' i n i t i a t i o n\n"
        "P r o j e t  a c a d � m i q u e\n"
        "A p p l i c a t i o n  w e b"
    )
    cv_text = repair_spaced_pdf_text(extracted)
    rubric = load_rubric(ROOT / "data/rubrics/offre_03_data.json")

    experience_score, _ = evaluate_category(cv_text, "experiences", rubric["experiences"])
    project_score, _ = evaluate_category(cv_text, "projets", rubric["projets"])
    education_score, _ = evaluate_category(cv_text, "formation", rubric["formation"])

    assert "Diplom�e en informatique" in cv_text
    assert experience_score == 10
    assert project_score == 5
    assert education_score == 5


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


def test_stagiaire_in_repeated_experience_sections_is_scored_as_an_internship() -> None:
    cv_text = (
        "Profile\n"
        "A la recherche d'un stage en informatique.\n"
        "Experience\n"
        "Profile et formation dans un CV a deux colonnes.\n"
        "Formation\n"
        "Diplome en informatique.\n"
        "Experience\n"
        "Juin 2025 - Juillet 2025\n"
        "Stagiaire a 3S Standard Sharing Software\n"
        "Stage d'initiation\n"
        "Application web de gestion de projet."
    )
    rubric = load_rubric(ROOT / "data/rubrics/offre_02_react.json")

    experience_score, details = evaluate_category(
        cv_text,
        "experiences",
        rubric["experiences"][:1],
    )

    internship = details[0]
    assert experience_score == 10
    assert internship.awarded_points == 10
    assert internship.evidence == ["Stagiaire a 3S Standard Sharing Software"]


def test_stage_search_is_not_experience_and_university_project_is_recognized() -> None:
    cv_text = (
        "Nour Ben Youssef\n"
        "Etudiante en informatique | Premiere recherche de stage\n"
        "Profil\n"
        "Etudiante debutante, motivee pour apprendre et progresser.\n"
        "Formation\n"
        "1ere annee en informatique - Faculte des sciences\n"
        "Competences techniques\n"
        "HTML, CSS, notions de Java, Word, Excel\n"
        "Experience professionnelle\n"
        "Aucune experience professionnelle.\n"
        "Projets realises\n"
        "Projet universitaire : Site de presentation\n"
        "Page web statique en HTML et CSS."
    )
    rubric = load_rubric(ROOT / "data/rubrics/offre_03_data.json")

    experience_score, experience_details = evaluate_category(
        cv_text, "experiences", rubric["experiences"]
    )
    project_score, project_details = evaluate_category(
        cv_text, "projets", rubric["projets"]
    )
    internship = next(item for item in experience_details if item.name == "Stage en entreprise")
    university_project = next(
        item for item in project_details if item.name == "Projet informatique ou académique"
    )

    assert experience_score == 0
    assert internship.awarded_points == 0
    assert internship.evidence == []
    assert project_score == 5
    assert university_project.awarded_points == 5
    assert university_project.evidence == [
        "projet universitaire",
        "site de présentation",
        "page web statique",
    ]


def test_fictional_demo_pdf_matches_full_data_rubric() -> None:
    result = AIService().analyze(
        AnalysisInput(
            cv_path=ROOT / "data/cv_demo_rubric_data_100.pdf",
            offer_path=ROOT / "data/offre_03_data_python.txt",
            rubric_path=ROOT / "data/rubrics/offre_03_data.json",
            candidate_name="Candidat demo fictif",
            offer_title="Stage Data Python",
        )
    )

    assert result.score_total == 100
    assert result.score_competences == 60
    assert result.score_experiences == 25
    assert result.score_projets == 10
    assert result.score_formation == 5


def test_rest_api_in_project_section_counts_as_an_informatics_project() -> None:
    result = AIService().analyze(
        AnalysisInput(
            cv_path=ROOT / "data/cv_05_karim_dridi.pdf",
            offer_path=ROOT / "data/offre_03_data_python.txt",
            rubric_path=ROOT / "data/rubrics/offre_03_data.json",
            candidate_name="Karim Dridi",
            offer_title="Stage PFE - plateforme IA",
        )
    )
    informatics_project = next(
        item for item in result.details if item.name == "Projet informatique ou académique"
    )
    data_project = next(
        item for item in result.details if item.name == "Projet Data ou intelligence artificielle"
    )

    assert result.score_projets == 5
    assert informatics_project.awarded_points == 5
    assert "api" in informatics_project.evidence
    assert "api rest" in informatics_project.evidence
    assert data_project.awarded_points == 0


def test_omar_web_projects_match_the_technical_project_lexicon() -> None:
    result = AIService().analyze(
        AnalysisInput(
            cv_path=ROOT / "data/cv_03_omar_trabelsi.pdf",
            offer_path=ROOT / "data/offre_02_web_react.txt",
            rubric_path=ROOT / "data/rubrics/offre_02_react.json",
            candidate_name="Omar Trabelsi",
            offer_title="Stage développeur React",
        )
    )

    project = next(
        item
        for item in result.details
        if item.name == "Projet web personnel ou universitaire"
    )
    assert result.score_projets == 10
    assert project.awarded_points == 10
    assert any("react" in evidence.lower() for evidence in project.evidence)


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
