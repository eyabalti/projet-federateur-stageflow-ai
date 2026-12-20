from importlib import import_module

from ai_service import AnalysisError, SemanticEngineError
from main import app
from sqlalchemy.exc import SQLAlchemyError

from database import get_db

analysis_router = import_module("routers.analysis")


PAYLOAD = {
    "application_id": "ccccccc1-0000-4000-8000-000000000001",
    "candidate_name": "Eya Balti",
    "offer_title": "Stage Développement Informatique",
    "cv_text": "Compétences : Python, Java et SQL.",
    "offer_text": "Stage en informatique avec Python et Java.",
}


def test_analyze_returns_422_when_analysis_fails(client, monkeypatch):
    def fail_analysis(**kwargs):
        raise AnalysisError("Analyse impossible.")

    monkeypatch.setattr(analysis_router, "analyze_text", fail_analysis)

    response = client.post("/api/v1/analyze", json=PAYLOAD)

    assert response.status_code == 422
    assert response.json()["detail"] == "Analyse impossible."


def test_analyze_returns_503_when_semantic_engine_fails(client, monkeypatch):
    def fail_analysis(**kwargs):
        raise SemanticEngineError("Moteur sémantique indisponible.")

    monkeypatch.setattr(analysis_router, "analyze_text", fail_analysis)

    response = client.post("/api/v1/analyze", json=PAYLOAD)

    assert response.status_code == 503
    assert response.json()["detail"] == "Moteur sémantique indisponible."


def test_analyze_rolls_back_when_database_commit_fails(client, monkeypatch):
    def fake_analysis(**kwargs):
        return {
            "model_version": "test-model",
            "score_total": 70,
            "score_competences": 40,
            "score_experiences": 20,
            "score_projects": 7,
            "score_formation": 3,
            "competences_communes": ["Python"],
            "competences_manquantes": ["Java"],
            "details": [],
            "message": "Score indicatif.",
            "similarity_score": 0.7,
            "latency_ms": 1,
        }

    class BrokenSession:
        rollback_called = False

        def add(self, record):
            pass

        def commit(self):
            raise SQLAlchemyError("database unavailable")

        def rollback(self):
            self.rollback_called = True

    session = BrokenSession()

    def override_get_db():
        yield session

    monkeypatch.setattr(analysis_router, "analyze_text", fake_analysis)
    monkeypatch.setitem(app.dependency_overrides, get_db, override_get_db)

    response = client.post("/api/v1/analyze", json=PAYLOAD)

    assert response.status_code == 500
    assert response.json()["detail"] == "Erreur de persistance en PostgreSQL."
    assert session.rollback_called
