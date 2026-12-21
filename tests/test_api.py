import json
import shutil
from pathlib import Path

import ai_service
import anyio
import httpx
import main

ROOT = Path(__file__).resolve().parents[1]


def copy_test_files(destination: Path, relative_paths: list[str]) -> None:
    for relative_path in relative_paths:
        source = ROOT / relative_path
        target = destination / relative_path
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, target)


def request(method: str, path: str) -> httpx.Response:
    async def send_request() -> httpx.Response:
        transport = httpx.ASGITransport(app=main.app)
        async with httpx.AsyncClient(
            transport=transport,
            base_url="http://testserver",
        ) as client:
            return await client.request(method, path)

    return anyio.run(send_request)


def test_swagger_run_returns_reference_score_and_saves_result(
    tmp_path: Path,
    monkeypatch,
) -> None:
    copy_test_files(
        tmp_path,
        [
            "data/cv_01_yassine_benali.pdf",
            "data/offre_01_java_abc_technologie.txt",
            "data/rubrics/offre_01_java.json",
        ],
    )
    monkeypatch.setattr(main, "ROOT", tmp_path)

    response = request("POST", "/tests/cv-yassine-ben-ali/run")

    assert response.status_code == 200
    payload = response.json()
    assert payload["result"]["score_total"] == 74
    assert "74.0/100" in payload["message"]
    assert "indicatif" in payload["message"]
    assert Path(payload["saved_to"]).is_file()


def test_swagger_empty_cv_returns_422_and_saves_error(
    tmp_path: Path,
    monkeypatch,
) -> None:
    copy_test_files(
        tmp_path,
        [
            "data/cv_vide_test.txt",
            "data/offre_01_java_abc_technologie.txt",
            "data/rubrics/offre_01_java.json",
        ],
    )
    monkeypatch.setattr(main, "ROOT", tmp_path)

    response = request("POST", "/tests/cv-vide-test/run")

    assert response.status_code == 422
    payload = response.json()["detail"]
    assert "Aucun texte détecté" in payload["message"]
    saved_error = Path(payload["saved_to"])
    assert json.loads(saved_error.read_text(encoding="utf-8"))["status"] == "error"


def test_swagger_inappropriate_cv_returns_zero_and_saves_result(
    tmp_path: Path,
    monkeypatch,
) -> None:
    copy_test_files(
        tmp_path,
        [
            "data/cv_inapproprie_test.txt",
            "data/offre_01_java_abc_technologie.txt",
            "data/rubrics/offre_01_java.json",
        ],
    )
    monkeypatch.setattr(main, "ROOT", tmp_path)

    response = request("POST", "/tests/cv-inapproprie-test/run")

    assert response.status_code == 200
    payload = response.json()
    assert payload["result"]["score_total"] == 0
    assert "score indicatif de 0.0/100" in payload["message"]
    assert Path(payload["saved_to"]).is_file()


def test_swagger_documents_all_registered_test_routes() -> None:
    docs_response = request("GET", "/docs")
    tests_response = request("GET", "/tests")
    openapi_response = request("GET", "/openapi.json")

    assert docs_response.status_code == 200
    assert tests_response.status_code == 200
    assert openapi_response.status_code == 200
    test_ids = tests_response.json()
    assert len(test_ids) == 8
    assert "cv-yassine-ben-ali" in test_ids
    assert "cv-vide-test" in test_ids
    operations = openapi_response.json()["paths"]
    assert "/tests/{test_id}/run" in operations
    assert "post" in operations["/tests/{test_id}/run"]


def test_v1_analyze_contract_exists_in_openapi() -> None:
    openapi_response = request("GET", "/openapi.json")
    operation = openapi_response.json()["paths"]["/api/v1/analyze"]["post"]

    assert openapi_response.status_code == 200
    assert operation["responses"]["201"]
    assert "requestBody" in operation


def test_v1_analyze_rejects_short_cv_with_422() -> None:
    async def send_request() -> httpx.Response:
        transport = httpx.ASGITransport(app=main.app)
        async with httpx.AsyncClient(
            transport=transport,
            base_url="http://testserver",
        ) as client:
            return await client.post(
                "/api/v1/analyze",
                json={
                    "application_id": "ccccccc1-0000-4000-8000-000000000001",
                    "candidate_name": "Yassine Ben Ali",
                    "offer_title": "Stage développeur Java",
                    "cv_text": "court",
                    "offer_text": "Stage Java avec SQL, Spring Boot et Git.",
                },
            )

    response = anyio.run(send_request)

    assert response.status_code == 422


def test_predict_route_returns_201_and_reference_score() -> None:
    async def send_request() -> httpx.Response:
        transport = httpx.ASGITransport(app=main.app)
        async with httpx.AsyncClient(
            transport=transport,
            base_url="http://testserver",
        ) as client:
            return await client.post(
                "/predict",
                json={
                    "cv_path": str(ROOT / "data/cv_01_yassine_benali.pdf"),
                    "offer_path": str(ROOT / "data/offre_01_java_abc_technologie.txt"),
                    "rubric_path": str(ROOT / "data/rubrics/offre_01_java.json"),
                    "candidate_name": "Yassine Ben Ali",
                    "offer_title": "Stage developpeur Java",
                },
            )

    response = anyio.run(send_request)

    assert response.status_code == 201
    payload = response.json()
    assert payload["score_total"] == 74
    assert payload["rubric_name"] == "Entreprise ABC - Java"
    assert payload["rubric_version"] == 1
    assert payload["details"][0]["name"] == "Java"
    assert payload["details"][0]["max_points"] == 20
    assert "evidence" in payload["details"][0]
    assert "explanation" in payload["details"][0]


def test_predict_reports_local_model_unavailable_as_503(monkeypatch) -> None:
    def unavailable(*_args, **_kwargs):
        raise ai_service.SemanticEngineError(
            "Le moteur sémantique local Ollama est indisponible."
        )

    monkeypatch.setattr(
        ai_service,
        "request_ollama_semantic_analysis",
        unavailable,
    )
    async def send_request() -> httpx.Response:
        transport = httpx.ASGITransport(app=main.app)
        async with httpx.AsyncClient(
            transport=transport,
            base_url="http://testserver",
        ) as client:
            return await client.post(
                "/predict",
                json={
                    "cv_path": str(ROOT / "data/cv_01_yassine_benali.pdf"),
                    "offer_path": str(ROOT / "data/offre_01_java_abc_technologie.txt"),
                    "rubric_path": str(ROOT / "data/rubrics/offre_01_java.json"),
                    "candidate_name": "Yassine Ben Ali",
                    "offer_title": "Stage developpeur Java",
                },
            )

    response = anyio.run(send_request)

    assert response.status_code == 503
    assert "Ollama est indisponible" in response.json()["detail"]
