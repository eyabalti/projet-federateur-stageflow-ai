import ai_service
import pytest

request_ollama_semantic_analysis = ai_service.request_ollama_semantic_analysis


def build_rubric():
    return {
        "competences": [{"name": "Python", "points": 60, "aliases": ["Python"]}],
        "experiences": [
            {
                "name": "Expérience professionnelle en cybersécurité",
                "points": 25,
                "keywords": ["cybersécurité"],
            }
        ],
        "projets": [
            {
                "name": "Projet informatique",
                "points": 10,
                "keywords": ["projet informatique"],
            }
        ],
        "formation": [
            {
                "name": "Formation informatique",
                "points": 5,
                "keywords": ["informatique"],
            }
        ],
    }


def test_cybersecurity_role_counts_without_professional_keyword(monkeypatch) -> None:
    cv_text = (
        "Experiences\n"
        "Analyste SOC junior chez CyberSec, Tunis, 2023-2025. "
        "Surveillance SIEM, investigation d'alertes et réponse aux incidents."
    )
    rubric = build_rubric()
    evidence = "Experience en cybersecurite avec analyse SOC"
    monkeypatch.setattr(
        ai_service,
        "request_ollama_semantic_analysis",
        lambda *_: ai_service.SemanticAssessment(
            criteria=[
                ai_service.SemanticCriterionDecision(
                    category="competences",
                    criterion_index=0,
                    matched=False,
                ),
                ai_service.SemanticCriterionDecision(
                    category="experiences",
                    criterion_index=0,
                    matched=True,
                    evidence=[evidence],
                ),
                ai_service.SemanticCriterionDecision(
                    category="projets",
                    criterion_index=0,
                    matched=False,
                ),
                ai_service.SemanticCriterionDecision(
                    category="formation",
                    criterion_index=0,
                    matched=False,
                ),
            ]
        ),
    )

    scores, _, _, details = ai_service.evaluate_rubric_semantically(
        cv_text,
        "Offre d'analyste cybersécurité",
        rubric,
    )

    assert "professionnel" not in cv_text.lower()
    assert scores["experiences"] == 25
    experience = next(item for item in details if item.category == "experiences")
    assert experience.evidence == [cv_text.splitlines()[1]]


def test_stage_search_and_academic_project_are_not_professional_experience(
    monkeypatch,
) -> None:
    cv_text = (
        "Profil: recherche un stage en cybersécurité.\n"
        "Projet universitaire: simulation d'alertes SOC."
    )
    monkeypatch.setattr(
        ai_service,
        "request_ollama_semantic_analysis",
        lambda *_: ai_service.SemanticAssessment(
            criteria=[
                ai_service.SemanticCriterionDecision(
                    category="competences",
                    criterion_index=0,
                    matched=False,
                ),
                ai_service.SemanticCriterionDecision(
                    category="experiences",
                    criterion_index=0,
                    matched=False,
                ),
                ai_service.SemanticCriterionDecision(
                    category="projets",
                    criterion_index=0,
                    matched=True,
                    evidence=["Projet universitaire: simulation d'alertes SOC."],
                ),
                ai_service.SemanticCriterionDecision(
                    category="formation",
                    criterion_index=0,
                    matched=False,
                ),
            ]
        ),
    )

    scores, _, _, details = ai_service.evaluate_rubric_semantically(
        cv_text,
        "Offre d'analyste cybersécurité",
        build_rubric(),
    )

    assert scores["experiences"] == 0
    assert scores["projets"] == 10
    experience = next(item for item in details if item.category == "experiences")
    assert experience.evidence == []


def test_project_lexicon_recognizes_technical_work_without_rubric_phrase(
    monkeypatch,
) -> None:
    rubric = build_rubric()
    cv_text = (
        "Competences techniques\nReact\n"
        "Projets realises\n"
        "Projet : Gestion des commandes\n"
        "Developpement realise en Java avec une base SQL."
    )

    def unmatched_criteria(*args, criterion_keys=None):
        requested_rubric = args[2]
        return ai_service.SemanticAssessment(
            criteria=[
                ai_service.SemanticCriterionDecision(
                    category=category,
                    criterion_index=index,
                    matched=False,
                )
                for category, rules in requested_rubric.items()
                for index, _ in enumerate(rules)
                if criterion_keys is None or (category, index) in criterion_keys
            ]
        )

    monkeypatch.setattr(
        ai_service,
        "request_ollama_semantic_analysis",
        unmatched_criteria,
    )

    scores, _, _, details = ai_service.evaluate_rubric_semantically(
        cv_text,
        "Offre de developpement web",
        rubric,
    )

    project = next(item for item in details if item.category == "projets")
    assert scores["projets"] == 10
    assert project.awarded_points == 10
    assert project.evidence == [
        "Developpement realise en Java avec une base SQL."
    ]


def test_web_project_lexicon_does_not_award_data_project_points(
    monkeypatch,
) -> None:
    rubric = build_rubric()
    rubric["projets"] = [
        {
            "name": "Projet Data ou intelligence artificielle",
            "points": 10,
            "keywords": ["projet data", "projet ia"],
        }
    ]
    cv_text = (
        "Projets realises\n"
        "Projet : Site web de gestion des etudiants\n"
        "Utilisation de HTML et CSS."
    )

    monkeypatch.setattr(
        ai_service,
        "request_ollama_semantic_analysis",
        lambda *_args, **_kwargs: ai_service.SemanticAssessment(
            criteria=[
                ai_service.SemanticCriterionDecision(
                    category=category,
                    criterion_index=index,
                    matched=False,
                )
                for category, rules in rubric.items()
                for index, _ in enumerate(rules)
            ]
        ),
    )

    scores, _, _, details = ai_service.evaluate_rubric_semantically(
        cv_text,
        "Offre Data",
        rubric,
    )

    project = next(item for item in details if item.category == "projets")
    assert scores["projets"] == 0
    assert project.evidence == []


def test_model_cannot_award_points_with_fabricated_evidence(monkeypatch) -> None:
    cv_text = "Profil: recherche un stage en cybersécurité."
    monkeypatch.setattr(
        ai_service,
        "request_ollama_semantic_analysis",
        lambda *_: ai_service.SemanticAssessment(
            criteria=[
                ai_service.SemanticCriterionDecision(
                    category="competences",
                    criterion_index=0,
                    matched=False,
                ),
                ai_service.SemanticCriterionDecision(
                    category="experiences",
                    criterion_index=0,
                    matched=True,
                    evidence=["Analyste SOC chez SecureNet de 2023 à 2025."],
                ),
                ai_service.SemanticCriterionDecision(
                    category="projets",
                    criterion_index=0,
                    matched=False,
                ),
                ai_service.SemanticCriterionDecision(
                    category="formation",
                    criterion_index=0,
                    matched=False,
                ),
            ]
        ),
    )

    scores, _, _, details = ai_service.evaluate_rubric_semantically(
        cv_text,
        "Offre d'analyste cybersécurité",
        build_rubric(),
    )

    assert scores["experiences"] == 0
    experience = next(item for item in details if item.category == "experiences")
    assert experience.awarded_points == 0
    assert experience.evidence == []
    assert "rejetée" in experience.explanation


def test_semantic_engine_rejects_remote_ollama_over_http(monkeypatch) -> None:
    monkeypatch.setenv("OLLAMA_BASE_URL", "http://example.com")

    with pytest.raises(
        ai_service.SemanticEngineError,
        match="HTTP en local ou HTTPS",
    ):
        request_ollama_semantic_analysis("", "", build_rubric())


def test_incomplete_model_response_is_retried_and_missing_results_get_no_points(
    monkeypatch,
) -> None:
    requests = []

    def incomplete_response(*args, criterion_keys=None):
        requests.append((criterion_keys, len(args)))
        return ai_service.SemanticAssessment(
            criteria=[
                ai_service.SemanticCriterionDecision(
                    category="experiences",
                    criterion_index=0,
                    matched=False,
                )
            ]
        )

    monkeypatch.setattr(
        ai_service,
        "request_ollama_semantic_analysis",
        incomplete_response,
    )

    scores, _, _, details = ai_service.evaluate_rubric_semantically(
        "",
        "",
        build_rubric(),
    )

    assert len(requests) == 2
    assert requests[0] == (None, 3)
    assert requests[1] == (
        {
            ("competences", 0),
            ("projets", 0),
            ("formation", 0),
        },
        3,
    )
    assert scores == {
        "competences": 0,
        "experiences": 0,
        "projets": 0,
        "formation": 0,
    }
    assert any("nouvelle tentative" in item.explanation for item in details)
