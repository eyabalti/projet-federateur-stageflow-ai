
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from models.stageflow import AiAnalysis
from schemas.analyses import AnalysisHistoryResponse
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_db

router = APIRouter(prefix="/api/v1/analyses", tags=["Historique"])
DB_DEPENDENCY = Depends(get_db)


@router.get(
    "/{analysis_id}",
    response_model=AnalysisHistoryResponse,
    summary="Consulter une analyse",
    description="Retourne une analyse IA par son identifiant.",
)
def get_analysis(analysis_id: UUID, db: Session = DB_DEPENDENCY):
    try:
        record = db.scalar(
            select(AiAnalysis).where(AiAnalysis.id == analysis_id)
        )
    except SQLAlchemyError as error:
        raise HTTPException(
            status_code=500,
            detail="Erreur de lecture PostgreSQL.",
        ) from error

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Analyse introuvable.",
        )

    return record
