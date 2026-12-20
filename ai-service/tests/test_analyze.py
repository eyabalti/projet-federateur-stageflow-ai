def test_analyze_valid_data(client):
    """Tester une demande d'analyse avec des données valides."""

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