
import uuid
from datetime import UTC, datetime

from ai_service import AnalysisError, SemanticEngineError
from fastapi import APIRouter, Depends, HTTPException, status
from models.stageflow import AiAnalysis
from schemas.analysis import AnalysisRequest, AnalysisResponse
from services.ai_text_service import analyze_text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_db

router = APIRouter(prefix="/api/v1", tags=["Analyse IA"])
DB_DEPENDENCY = Depends(get_db)


@router.post(
    "/analyze",
    response_model=AnalysisResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Analyser un CV et une offre",
    description="Compare le CV a l'offre, calcule les scores et persiste le resultat.",
)
def analyze(payload: AnalysisRequest, db: Session = DB_DEPENDENCY):
    try:
        result = analyze_text(
            cv_text=payload.cv_text,
            offer_text=payload.offer_text,
            candidate_name=payload.candidate_name,
            offer_title=payload.offer_title,
        )
    except SemanticEngineError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except AnalysisError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error

    analysis_id = uuid.uuid4()

    record = AiAnalysis(
        id=analysis_id,
        application_id=payload.application_id,
        requested_by=payload.requested_by,
        model_version=result["model_version"],
        status="SUCCESS",
        score_total=result["score_total"],
        score_skills=result["score_competences"],
        score_experience=result["score_experiences"],
        score_projects=result["score_projects"],
        score_education=result["score_formation"],
        structured_output={
            "score": result["score_total"],
            "competences_communes": result["competences_communes"],
            "competences_manquantes": result["competences_manquantes"],
            "details": result["details"],
            "message": result["message"],
            "similarity_score": result["similarity_score"],
        },
        latency_ms=result["latency_ms"],
        created_at=datetime.now(UTC),
    )

    try:
        db.add(record)
        db.commit()
        db.refresh(record)
    except SQLAlchemyError as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Erreur de persistance en PostgreSQL.",
        ) from error

    return AnalysisResponse(
        id=analysis_id,
        application_id=payload.application_id,
        score_total=result["score_total"],
        score_competences=result["score_competences"],
        score_experiences=result["score_experiences"],
        score_projects=result["score_projects"],
        score_formation=result["score_formation"],
        competences_communes=result["competences_communes"],
        competences_manquantes=result["competences_manquantes"],
        message=result["message"],
        latency_ms=result["latency_ms"],
    )
