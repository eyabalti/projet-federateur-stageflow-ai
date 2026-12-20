from importlib import import_module

analysis_router = import_module("routers.analysis")


def test_analyze_valid_data(client, monkeypatch):
    """Tester une demande d'analyse avec des données valides."""

    def fake_analysis(**kwargs):
        return {
            "model_version": "test-model",
            "score_total": 73,
            "score_competences": 43,
            "score_experiences": 20,
            "score_projects": 7,
            "score_formation": 3,
            "competences_communes": ["Python"],
            "competences_manquantes": ["Java"],
            "details": [],
            "message": "Score indicatif.",
            "similarity_score": 0.75,
            "latency_ms": 12,
        }

    monkeypatch.setattr(analysis_router, "analyze_text", fake_analysis)

    payload = {
        "application_id": "ccccccc1-0000-4000-8000-000000000001",
        "candidate_name": "Eya Balti",
        "offer_title": "Stage Développement Informatique",
        "cv_text": (
            "Etudiante en informatique. "
            "Competences : Python, Java, SQL et React."
        ),
        "offer_text": (
            "Nous recherchons un stagiaire informatique "
            "avec des connaissances en Python et Java."
        )
    }

    response = client.post(
        "/api/v1/analyze",
        json=payload
    )

    print("\nSTATUT HTTP :", response.status_code)
    print("REPONSE FASTAPI :", response.json())

    assert response.status_code == 201
    assert response.headers["content-type"].startswith(
        "application/json"
    )