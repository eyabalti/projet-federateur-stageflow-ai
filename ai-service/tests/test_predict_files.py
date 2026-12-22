import main


def test_predict_files_passes_document_contents_without_shared_paths(
    client, monkeypatch
):
    cv_content = b"%PDF-1.4 candidate"
    offer_content = b"Stage developpeur Java"
    captured = {}

    def inspect_analysis(_, analysis_input):
        captured["cv_path"] = analysis_input.cv_path
        captured["cv_content"] = analysis_input.cv_path.read_bytes()
        captured["offer_content"] = analysis_input.offer_path.read_bytes()
        captured["rubric_path"] = analysis_input.rubric_path
        raise main.AnalysisError("analyse de test")

    monkeypatch.setattr(main.AIService, "analyze", inspect_analysis)
    response = client.post(
        "/predict/files",
        data={
            "candidate_name": "CV importé",
            "offer_title": "Stage développeur Java",
            "rubric_name": "offre_01_java.json",
        },
        files={
            "cv": ("candidate.pdf", cv_content, "application/pdf"),
            "offer": ("offer.txt", offer_content, "text/plain"),
        },
    )

    assert response.status_code == 422
    assert response.json()["detail"] == "analyse de test"
    assert captured["cv_content"] == cv_content
    assert captured["offer_content"] == offer_content
    assert captured["rubric_path"].is_file()
    assert not captured["cv_path"].exists()


def test_predict_files_openapi_declares_multipart_upload(client):
    operation = client.get("/openapi.json").json()["paths"]["/predict/files"]["post"]

    assert operation["requestBody"]["content"]["multipart/form-data"]
