import json
from pathlib import Path
import shutil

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
