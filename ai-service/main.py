
import json
import sys
from pathlib import Path

from fastapi import FastAPI, HTTPException

ROOT = Path(__file__).resolve().parents[1]
AI_FOLDER = Path(__file__).resolve().parent
sys.path.insert(0, str(AI_FOLDER))

from ai_service import AIService, AnalysisError
from schemas.models import AnalysisInput

app = FastAPI(
    title="StageFlow AI",
    description="Micro-service d'analyse des CV et des offres de stage",
    version="1.0.0"
)

TESTS = {
    "cv-yassine-ben-ali": {
        "candidate": "Yassine Ben Ali",
        "title": "Stage développeur Java",
        "cv": "data/cv_01_yassine_benali.pdf",
        "offer": "data/offre_01_java_abc_technologie.txt",
        "rubric": "data/rubrics/offre_01_java.json",
    },
    "cv-mariem-jlassi": {
        "candidate": "Mariem Jlassi",
        "title": "Stage développeur Java",
        "cv": "data/cv_02_mariem_jlassi.pdf",
        "offer": "data/offre_01_java_abc_technologie.txt",
        "rubric": "data/rubrics/offre_01_java.json",
    },
    "cv-omar-trabelsi": {
        "candidate": "Omar Trabelsi",
        "title": "Stage développeur React",
        "cv": "data/cv_03_omar_trabelsi.pdf",
        "offer": "data/offre_02_web_react.txt",
        "rubric": "data/rubrics/offre_02_react.json",
    },
    "cv-ines-mansouri": {
        "candidate": "Ines Mansouri",
        "title": "Stage Data Python",
        "cv": "data/cv_04_ines_mansouri.pdf",
        "offer": "data/offre_03_data_python.txt",
        "rubric": "data/rubrics/offre_03_data.json",
    },
    "cv-karim-dridi": {
        "candidate": "Karim Dridi",
        "title": "Stage développeur Java",
        "cv": "data/cv_05_karim_dridi.pdf",
        "offer": "data/offre_01_java_abc_technologie.txt",
        "rubric": "data/rubrics/offre_01_java.json",
    },
    "cv-nour-ben-youssef": {
        "candidate": "Nour Benyoussef",
        "title": "Stage développeur Java",
        "cv": "data/cv_06_nour_benyoussef.pdf",
        "offer": "data/offre_01_java_abc_technologie.txt",
        "rubric": "data/rubrics/offre_01_java.json",
    },
    "cv-vide-test": {
        "candidate": "Test CV vide",
        "title": "Stage développeur Java",
        "cv": "data/cv_vide_test.txt",
        "offer": "data/offre_01_java_abc_technologie.txt",
        "rubric": "data/rubrics/offre_01_java.json",
    },
    "cv-inapproprie-test": {
        "candidate": "CV inapproprie test",
        "title": "Stage développeur Java",
        "cv": "data/cv_inapproprie_test.txt",
        "offer": "data/offre_01_java_abc_technologie.txt",
        "rubric": "data/rubrics/offre_01_java.json",
    },
}


@app.get("/")
def home():
    return {
        "message": "Bienvenue dans StageFlow AI"
    }


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "StageFlow AI"
    }


@app.get("/tests")
def list_tests():
    """Liste les cas de test disponibles dans Swagger."""
    return TESTS


@app.post("/tests/{test_id}/run")
def run_test(test_id: str):
    """Execute un test et enregistre automatiquement le resultat dans results/."""
    test = TESTS.get(test_id)

    if test is None:
        raise HTTPException(
            status_code=404,
            detail=f"Test inconnu : {test_id}",
        )

    try:
        result = AIService().analyze(
            AnalysisInput(
                cv_path=ROOT / test["cv"],
                offer_path=ROOT / test["offer"],
                rubric_path=ROOT / test["rubric"],
                candidate_name=test["candidate"],
                offer_title=test["title"],
            )
        )

        output_folder = ROOT / "results"
        output_folder.mkdir(parents=True, exist_ok=True)
        output_file = (
            output_folder
            / f"swagger_{test_id}_{result.candidate_name.replace(' ', '_')}.json"
        )
        output_file.write_text(
            result.model_dump_json(indent=2),
            encoding="utf-8",
        )

        message = (
            f"Analyse du CV de {result.candidate_name} effectuée à partir "
            f"de l'offre « {result.offer_title} ». "
            f"Vous avez obtenu le score indicatif de {result.score_total:.1f}/100. "
            "Ce résultat ne remplace pas une décision humaine."
        )

        return {
            "saved_to": str(output_file),
            "message": message,
            "result": result,
        }

    except AnalysisError as error:
        output_folder = ROOT / "results"
        output_folder.mkdir(parents=True, exist_ok=True)
        output_file = output_folder / f"swagger_{test_id}_error.json"
        output_file.write_text(
            json.dumps(
                {
                    "test_id": test_id,
                    "candidate": test["candidate"],
                    "status": "error",
                    "detail": str(error),
                },
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )
        message = (
            f"Impossible d'analyser le CV de {test['candidate']} à partir "
            f"de l'offre « {test['title']} » : {error}"
        )
        raise HTTPException(
            status_code=422,
            detail={
                "detail": str(error),
                "saved_to": str(output_file),
                "message": message,
            },
        )
