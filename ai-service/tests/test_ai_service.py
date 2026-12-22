import json
from pathlib import Path

import ai_service
import pytest
from ai_service import (
    AIService,
    AnalysisError,
    SemanticAssessment,
    SemanticCriterionDecision,
    SemanticEngineError,
)
from pydantic import ValidationError
from schemas.models import AnalysisInput


def _rubric():
    return {
        "grid_name": "Test rubric",
        "version": 1,
        "competences": [{"name": "Python", "points": 60, "aliases": ["Python"]}],
        "experiences": [{"name": "Experience", "points": 25, "keywords": ["analyste"]}],
        "projets": [{"name": "Projet web", "points": 10, "keywords": ["application"]}],
        "formation": [{"name": "Formation", "points": 5, "keywords": ["master"]}],
    }


def _all_decisions(rubric, evidence=None):
    decisions = []
    for category, rules in rubric.items():
        if category not in ai_service.CATEGORY_MAX:
            continue
        for index, _ in enumerate(rules):
            decisions.append(
                SemanticCriterionDecision(
                    category=category,
                    criterion_index=index,
                    matched=True,
                    evidence=[(evidence or {}).get(category, "")],
                )
            )
    return SemanticAssessment(criteria=decisions)


def test_normalize_repairs_accents_and_separators():
    assert ai_service.normalize("Développeur-web/IA") == "developpeur web ia"
    assert ai_service.contains_phrase("Développeur web confirmé", "developpeur web")
    assert not ai_service.contains_phrase("JavaScript", "Java")
    assert not ai_service.contains_phrase("Python", "")


def test_repair_spaced_pdf_text_and_preserve_normal_lines():
    assert ai_service.repair_spaced_pdf_text("P y t h o n") == "Python"
    assert ai_service.repair_spaced_pdf_text("NORMAL TEXTE") == "NORMAL TEXTE"


def test_extract_text_validates_extension_and_content(tmp_path):
    text_file = tmp_path / "cv.txt"
    text_file.write_text("\ufeffCV étudiant", encoding="utf-8")
    assert ai_service.extract_text(text_file) == "CV étudiant"

    with pytest.raises(AnalysisError, match="introuvable"):
        ai_service.extract_text(tmp_path / "missing.txt")

    unsupported = tmp_path / "cv.doc"
    unsupported.write_text("text", encoding="utf-8")
    with pytest.raises(AnalysisError, match="Format accepté"):
        ai_service.extract_text(unsupported)

    empty = tmp_path / "empty.txt"
    empty.write_text("  ", encoding="utf-8")
    with pytest.raises(AnalysisError, match="Aucun texte détecté"):
        ai_service.extract_text(empty)


def test_extract_text_reads_pdf_and_rejects_encrypted_pdf(tmp_path, monkeypatch):
    pdf_path = tmp_path / "cv.pdf"
    pdf_path.write_bytes(b"pdf")

    class Page:
        def extract_text(self):
            return "P y t h o n"

    class Reader:
        is_encrypted = False

        def __init__(self, path):
            self.pages = [Page()]

    monkeypatch.setattr(ai_service, "PdfReader", Reader)
    assert ai_service.extract_text(pdf_path) == "Python"

    class EncryptedReader(Reader):
        is_encrypted = True

    monkeypatch.setattr(ai_service, "PdfReader", EncryptedReader)
    with pytest.raises(AnalysisError, match="protégé"):
        ai_service.extract_text(pdf_path)


def test_load_rubric_validates_required_fields_and_totals(tmp_path):
    rubric_path = tmp_path / "rubric.json"
    rubric = _rubric()
    rubric_path.write_text(json.dumps(rubric), encoding="utf-8")
    assert ai_service.load_rubric(rubric_path) == rubric

    rubric_path.write_text("{invalid", encoding="utf-8")
    with pytest.raises(AnalysisError, match="Erreur JSON"):
        ai_service.load_rubric(rubric_path)

    rubric_path.write_text(json.dumps({"version": 1}), encoding="utf-8")
    with pytest.raises(AnalysisError, match="grid_name manquant"):
        ai_service.load_rubric(rubric_path)

    rubric["grid_name"] = "Test"
    rubric["version"] = 0
    rubric_path.write_text(json.dumps(rubric), encoding="utf-8")
    with pytest.raises(AnalysisError, match="Version JSON invalide"):
        ai_service.load_rubric(rubric_path)

    rubric["version"] = 1
    rubric["competences"] = []
    rubric_path.write_text(json.dumps(rubric), encoding="utf-8")
    with pytest.raises(AnalysisError, match="Critères absents"):
        ai_service.load_rubric(rubric_path)

    rubric["competences"] = [{"name": "Python"}]
    rubric_path.write_text(json.dumps(rubric), encoding="utf-8")
    with pytest.raises(AnalysisError, match="name et points"):
        ai_service.load_rubric(rubric_path)

    rubric["competences"] = [{"name": "Python", "points": True}]
    rubric_path.write_text(json.dumps(rubric), encoding="utf-8")
    with pytest.raises(AnalysisError, match="Valeur de points"):
        ai_service.load_rubric(rubric_path)

    rubric["competences"] = [{"name": "Python", "points": 1}]
    rubric_path.write_text(json.dumps(rubric), encoding="utf-8")
    with pytest.raises(AnalysisError, match="doit totaliser"):
        ai_service.load_rubric(rubric_path)


def test_extract_sections_and_find_experience_or_project_evidence():
    cv = (
        "Compétences\nPython\n"
        "Expérience professionnelle\n"
        "Stage réalisé chez Acme\n"
        "Projets\nApplication web React\n"
        "Formation\nMaster informatique"
    )
    assert ai_service.extract_section(cv, "competences") == "Python"
    assert ai_service.extract_section(cv, "experiences") == "Stage réalisé chez Acme"
    assert ai_service.extract_section(cv, "projets") == "Application web React"
    assert ai_service.extract_section(cv, "formation") == "Master informatique"
    assert ai_service.is_internship_criterion({"name": "Stage en entreprise"})
    assert ai_service.is_internship_criterion({"name": "Internship"})
    assert not ai_service.is_internship_criterion({"name": "Expérience"})
    assert ai_service.find_completed_internship_evidence(
        "Recherche de stage\nStage réalisé chez Acme"
    ) == ["Stage réalisé chez Acme"]
    assert ai_service.find_completed_internship_evidence("Recherche de stage") == []
    assert ai_service.find_project_technical_evidence(
        "Projets\nApplication web développée en React",
        {"name": "Projet web", "points": 10},
    ) == ["Application web développée en React"]
    assert ai_service.find_project_technical_evidence(
        "Projets\nAnalyse avec pandas",
        {"name": "Projet data", "points": 10},
    ) == ["Analyse avec pandas"]
    assert ai_service.find_project_technical_evidence(
        "Projets\nProjet sans détail",
        {"name": "Projet informatique", "points": 10},
    ) == []


def test_evaluate_skills_and_categories_support_any_all_and_invalid_modes():
    score, present, missing, details = ai_service.evaluate_skills(
        "Python avancé",
        [
            {"name": "Python", "points": 5},
            {"name": "Java", "points": 3, "aliases": ["Java", "JVM"]},
        ],
    )
    assert (score, present, missing) == (5, ["Python"], ["Java"])
    assert details[0].evidence == ["Python"]

    score, details = ai_service.evaluate_category(
        "Expérience professionnelle\nAnalyste SOC",
        "experiences",
        [
            {"name": "Expérience", "points": 5, "keywords": ["analyste", "SOC"]},
            {"name": "Stage en entreprise", "points": 3, "keywords": []},
        ],
    )
    assert score == 5
    assert details[0].awarded_points == 5
    assert details[1].awarded_points == 0
    with pytest.raises(AnalysisError, match="Mode incorrect"):
        ai_service.evaluate_category(
            "Formation\nMaster", "formation",
            [{"name": "Études", "points": 1, "keywords": ["master"], "match": "none"}],
        )


def test_semantic_request_validates_ollama_configuration(monkeypatch):
    monkeypatch.setenv("AI_SEMANTIC_PROVIDER", "ollama")
    rubric = _rubric()
    monkeypatch.setenv("OLLAMA_BASE_URL", "http://example.com")
    with pytest.raises(SemanticEngineError, match="HTTP en local ou HTTPS"):
        ai_service.request_ollama_semantic_analysis("cv", "offer", rubric)

    monkeypatch.setenv("OLLAMA_BASE_URL", "http://localhost:0")
    with pytest.raises(SemanticEngineError, match="URL valide"):
        ai_service.request_ollama_semantic_analysis("cv", "offer", rubric)

    monkeypatch.setenv("OLLAMA_BASE_URL", "https://user:password@example.com")
    with pytest.raises(SemanticEngineError, match="URL valide"):
        ai_service.request_ollama_semantic_analysis("cv", "offer", rubric)

    monkeypatch.setenv("OLLAMA_BASE_URL", "http://localhost:11434")
    monkeypatch.setenv("OLLAMA_MODEL", " ")
    with pytest.raises(SemanticEngineError, match="OLLAMA_MODEL"):
        ai_service.request_ollama_semantic_analysis("cv", "offer", rubric)

    monkeypatch.setenv("OLLAMA_MODEL", "test-model")
    monkeypatch.setenv("OLLAMA_TIMEOUT_SECONDS", "nan")
    with pytest.raises(SemanticEngineError, match="nombre positif"):
        ai_service.request_ollama_semantic_analysis("cv", "offer", rubric)


def test_semantic_request_builds_payload_and_parses_response(monkeypatch):
    monkeypatch.setenv("AI_SEMANTIC_PROVIDER", "ollama")
    monkeypatch.setenv("OLLAMA_BASE_URL", "https://ollama.example.com/")
    monkeypatch.setenv("OLLAMA_MODEL", "test-model")
    monkeypatch.setenv("OLLAMA_TIMEOUT_SECONDS", "2")
    monkeypatch.setenv("OLLAMA_API_KEY", "test-secret")
    response_body = json.dumps({
        "message": {
            "content": json.dumps({
                "criteria": [{
                    "category": "competences",
                    "criterion_index": 0,
                    "matched": True,
                    "evidence": ["Python"],
                }]
            })
        }
    }).encode()

    class Response:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def read(self):
            return response_body

    captured = {}

    def fake_urlopen(request, timeout):
        captured["request"] = request
        captured["timeout"] = timeout
        return Response()

    monkeypatch.setattr(ai_service, "urlopen", fake_urlopen)
    result = ai_service.request_ollama_semantic_analysis(
        "cv", "offer", _rubric(), {("competences", 0)}
    )
    assert result.criteria[0].evidence == ["Python"]
    assert captured["timeout"] == 2
    assert captured["request"].full_url == "https://ollama.example.com/api/chat"
    assert captured["request"].get_header("Authorization") == "Bearer test-secret"
    request_payload = json.loads(captured["request"].data)
    assert request_payload["model"] == "test-model"
    assert request_payload["stream"] is False
    assert len(request_payload["messages"]) == 2


@pytest.mark.parametrize(
    ("failure", "expected"),
    [
        (TimeoutError("slow"), "indisponible"),
        (json.JSONDecodeError("bad", "", 0), "illisible"),
    ],
)
def test_semantic_request_wraps_transport_and_decode_failures(
    monkeypatch, failure, expected
):
    monkeypatch.setenv("AI_SEMANTIC_PROVIDER", "ollama")
    monkeypatch.setenv("OLLAMA_BASE_URL", "http://localhost:11434")
    monkeypatch.setattr(ai_service, "urlopen", lambda *args, **kwargs: (_ for _ in ()).throw(failure))
    with pytest.raises(SemanticEngineError, match=expected):
        ai_service.request_ollama_semantic_analysis("cv", "offer", _rubric())


def test_semantic_request_rejects_invalid_model_response(monkeypatch):
    monkeypatch.setenv("AI_SEMANTIC_PROVIDER", "ollama")
    monkeypatch.setenv("OLLAMA_BASE_URL", "http://localhost:11434")

    class Response:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def read(self):
            return b'{"message":{"content":"not-json"}}'

    monkeypatch.setattr(ai_service, "urlopen", lambda *args, **kwargs: Response())
    with pytest.raises(SemanticEngineError, match="format attendu"):
        ai_service.request_ollama_semantic_analysis("cv", "offer", _rubric())

    class MissingContent(Response):
        def read(self):
            return b'{"message":{}}'

    monkeypatch.setattr(ai_service, "urlopen", lambda *args, **kwargs: MissingContent())
    with pytest.raises(SemanticEngineError, match="format attendu"):
        ai_service.request_ollama_semantic_analysis("cv", "offer", _rubric())


def test_gemini_demo_mode_allows_only_repository_fixtures(monkeypatch):
    monkeypatch.setenv("AI_SEMANTIC_PROVIDER", "gemini")
    cv_text = ai_service.extract_text(
        ai_service.DATA_DIRECTORY / "cv_01_yassine_benali.pdf"
    )
    offer_text = ai_service.extract_text(
        ai_service.DATA_DIRECTORY / "offre_01_java_abc_technologie.txt"
    )
    rubric = ai_service.load_rubric(
        ai_service.DATA_DIRECTORY / "rubrics" / "offre_01_java.json"
    )

    ai_service.ensure_gemini_demo_inputs(cv_text, offer_text, rubric)

    with pytest.raises(AnalysisError, match="mode Gemini gratuit"):
        ai_service.evaluate_rubric_semantically(
            "CV d'une candidature réelle", offer_text, rubric
        )
    with pytest.raises(AnalysisError, match="ne sont pas transmises à Gemini"):
        ai_service.ensure_gemini_demo_inputs(
            cv_text, offer_text + "\nDonnée privée", rubric
        )
    with pytest.raises(AnalysisError, match="grilles fictifs"):
        ai_service.ensure_gemini_demo_inputs(cv_text, offer_text, _rubric())


def test_gemini_request_builds_payload_and_parses_response(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-secret")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-test")
    monkeypatch.setenv("GEMINI_TIMEOUT_SECONDS", "3")
    response_body = json.dumps({
        "candidates": [{
            "content": {
                "parts": [{
                    "text": json.dumps({
                        "criteria": [{
                            "category": "competences",
                            "criterion_index": 0,
                            "matched": True,
                            "evidence": ["Python"],
                        }]
                    })
                }]
            }
        }]
    }).encode()

    class Response:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def read(self):
            return response_body

    captured = {}

    def fake_urlopen(request, timeout):
        captured["request"] = request
        captured["timeout"] = timeout
        return Response()

    monkeypatch.setattr(ai_service, "urlopen", fake_urlopen)
    result = ai_service.request_gemini_semantic_analysis(
        "synthetic cv", "synthetic offer", _rubric(), {("competences", 0)}
    )

    request = captured["request"]
    assert result.criteria[0].evidence == ["Python"]
    assert captured["timeout"] == 3
    assert request.full_url.endswith("/models/gemini-test:generateContent")
    assert request.get_header("X-goog-api-key") == "test-secret"
    payload = json.loads(request.data)
    assert payload["generationConfig"]["responseMimeType"] == "application/json"
    assert "responseJsonSchema" in payload["generationConfig"]


def test_gemini_request_requires_api_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    with pytest.raises(SemanticEngineError, match="GEMINI_API_KEY"):
        ai_service.request_gemini_semantic_analysis("cv", "offer", _rubric())


def test_semantic_request_dispatches_to_gemini(monkeypatch):
    monkeypatch.setenv("AI_SEMANTIC_PROVIDER", "gemini")
    expected = _all_decisions(_rubric())
    monkeypatch.setattr(
        ai_service,
        "request_gemini_semantic_analysis",
        lambda *args, **kwargs: expected,
    )

    assert ai_service.request_semantic_analysis(
        "synthetic cv", "synthetic offer", _rubric()
    ) is expected


def test_find_semantic_source_evidence_confirms_quote_and_overlap():
    cv = "Compétences\nPython et PostgreSQL\nExpérience\nAnalyste SOC chez Acme"
    assert ai_service.find_semantic_source_evidence(
        cv, "competences", ["Python et PostgreSQL"]
    ) == ["Python et PostgreSQL"]
    assert ai_service.find_semantic_source_evidence(
        cv, "experiences", ["SOC analyst at Acme company"]
    ) == ["Analyste SOC chez Acme"]
    assert ai_service.find_semantic_source_evidence(
        cv, "experiences", ["de la et un"]
    ) == []
    assert ai_service.find_semantic_source_evidence(
        cv, "formation", ["université"]
    ) == []


def test_evaluate_rubric_semantically_handles_direct_and_semantic_evidence(monkeypatch):
    rubric = _rubric()
    cv = (
        "Compétences\nPython\n"
        "Expérience professionnelle\nAnalyste SOC\n"
        "Projets\nApplication web React\n"
        "Formation\nMaster informatique"
    )
    monkeypatch.setattr(
        ai_service,
        "request_ollama_semantic_analysis",
        lambda *args, **kwargs: _all_decisions(
            rubric,
            {
                "competences": "Python",
                "experiences": "Analyste SOC",
                "projets": "Application web React",
                "formation": "Master informatique",
            },
        ),
    )
    scores, present, missing, details = ai_service.evaluate_rubric_semantically(
        cv, "Stage développeur", rubric
    )
    assert scores == {
        "competences": 60.0,
        "experiences": 25.0,
        "projets": 10.0,
        "formation": 5.0,
    }
    assert present == ["Python"]
    assert missing == []
    assert len(details) == 4


def test_evaluate_rubric_retries_missing_decisions_and_records_unresolved(monkeypatch):
    rubric = _rubric()
    calls = []
    first = SemanticAssessment(criteria=[])

    def fake_request(*args, **kwargs):
        calls.append(kwargs.get("criterion_keys"))
        if len(calls) == 1:
            return first
        return SemanticAssessment(criteria=[])

    monkeypatch.setattr(ai_service, "request_ollama_semantic_analysis", fake_request)
    scores, present, missing, details = ai_service.evaluate_rubric_semantically(
        "CV sans section", "Offre", rubric
    )
    assert len(calls) == 2
    assert calls[0] is None
    assert len(calls[1]) == 4
    assert scores == {category: 0.0 for category in ai_service.CATEGORY_MAX}
    assert present == []
    assert missing == ["Python"]
    assert all("nouvelle tentative" in detail.explanation for detail in details)


def test_evaluate_rubric_retries_duplicate_decisions(monkeypatch):
    rubric = _rubric()
    duplicate = SemanticCriterionDecision(
        category="competences", criterion_index=0, matched=True, evidence=["Python"]
    )
    calls = []

    def fake_request(*args, **kwargs):
        calls.append(kwargs.get("criterion_keys"))
        if len(calls) == 1:
            return SemanticAssessment(criteria=[duplicate, duplicate])
        return _all_decisions(rubric, {"competences": "Python"})

    monkeypatch.setattr(ai_service, "request_ollama_semantic_analysis", fake_request)
    scores, _, _, _ = ai_service.evaluate_rubric_semantically(
        "Compétences\nPython", "Offre", rubric
    )
    assert len(calls) == 2
    assert ("competences", 0) in calls[1]
    assert scores["competences"] == 60


def test_calculate_similarity_and_empty_text_error():
    assert ai_service.calculate_similarity("Python et Java", "Python et Java") == 1.0
    with pytest.raises(AnalysisError, match="similarité"):
        ai_service.calculate_similarity("", " ")


def test_ai_service_analyze_reads_inputs_and_returns_consistent_result(
    tmp_path, monkeypatch
):
    cv_path = tmp_path / "cv.txt"
    offer_path = tmp_path / "offer.txt"
    rubric_path = tmp_path / "rubric.json"
    cv_path.write_text("CV Python expérience projet master", encoding="utf-8")
    offer_path.write_text("Offre Python développeur", encoding="utf-8")
    rubric_path.write_text(json.dumps(_rubric()), encoding="utf-8")
    monkeypatch.setattr(
        ai_service,
        "evaluate_rubric_semantically",
        lambda *args: (
            {
                "competences": 60.0,
                "experiences": 0.0,
                "projets": 0.0,
                "formation": 0.0,
            },
            ["Python"],
            [],
            [
                ai_service.CriterionResult(
                    category="competences",
                    name="Python",
                    max_points=60,
                    awarded_points=60,
                    evidence=["Python"],
                    explanation="Critère détecté.",
                ),
                *[
                    ai_service.CriterionResult(
                        category=category,
                        name=f"test-{category}",
                        max_points=points,
                        awarded_points=0,
                        explanation="Critère non détecté.",
                    )
                    for category, points in [
                        ("experiences", 25),
                        ("projets", 10),
                        ("formation", 5),
                    ]
                ],
            ],
        ),
    )
    result = AIService().analyze(
        AnalysisInput(
            cv_path=cv_path,
            offer_path=offer_path,
            rubric_path=rubric_path,
            candidate_name="Candidate",
            offer_title="Developer internship",
        )
    )
    assert result.score_total == 60
    assert result.score_competences == 60
    assert result.rubric_name == "Test rubric"
    assert result.similarity_score > 0


def test_analysis_input_rejects_blank_names():
    with pytest.raises(ValidationError):
        AnalysisInput(
            cv_path=Path("cv.txt"),
            offer_path=Path("offer.txt"),
            rubric_path=Path("rubric.json"),
            candidate_name=" ",
            offer_title="Offer",
        )
