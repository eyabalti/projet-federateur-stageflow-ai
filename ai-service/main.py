
import json
import sys
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, model_validator
from starlette.concurrency import run_in_threadpool

ROOT = Path(__file__).resolve().parents[1]
AI_FOLDER = Path(__file__).resolve().parent
sys.path.insert(0, str(AI_FOLDER))

from ai_service import AIService, AnalysisError, SemanticEngineError
from routers.analyses import router as analyses_router
from routers.analysis import router as analysis_router
from routers.documents import router as documents_router
from schemas.models import AIAnalysisResult, AnalysisInput


class PredictRequest(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")

    candidate_name: str = Field(min_length=1, max_length=150)
    offer_title: str = Field(min_length=5, max_length=200)
    cv_path: str = Field(min_length=5)
    offer_path: str = Field(min_length=5)
    rubric_path: str = Field(min_length=5)

    @model_validator(mode="after")
    def reject_blank_values(self) -> "PredictRequest":
        if not self.candidate_name.strip():
            raise ValueError("Le nom du candidat est obligatoire.")
        if not self.offer_title.strip():
            raise ValueError("Le titre de l'offre est obligatoire.")
        if not self.cv_path.strip() or not self.offer_path.strip() or not self.rubric_path.strip():
            raise ValueError("Les chemins des documents sont obligatoires.")
        return self

app = FastAPI(
    title="StageFlow AI",
    description="Micro-service d'analyse des CV et des offres de stage",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analysis_router)
app.include_router(documents_router)
app.include_router(analyses_router)


@app.post(
    "/predict",
    response_model=AIAnalysisResult,
    status_code=201,
    summary="Analyser un CV et une offre",
    description="Execute l'analyse IA sur des fichiers locaux valides et retourne le resultat structure.",
)
async def predict(payload: PredictRequest):
    try:
        analysis_input = AnalysisInput(
            cv_path=Path(payload.cv_path),
            offer_path=Path(payload.offer_path),
            rubric_path=Path(payload.rubric_path),
            candidate_name=payload.candidate_name,
            offer_title=payload.offer_title,
        )
        result = await run_in_threadpool(AIService().analyze, analysis_input)
        return result
    except SemanticEngineError as error:
        raise HTTPException(status_code=503, detail=str(error))
    except AnalysisError as error:
        raise HTTPException(status_code=422, detail=str(error))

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
            status_code=(
                503 if isinstance(error, SemanticEngineError) else 422
            ),
            detail={
                "detail": str(error),
                "saved_to": str(output_file),
                "message": message,
            },
        )
