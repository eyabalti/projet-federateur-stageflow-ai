import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_db
from models.stageflow import CvDocument
from schemas.documents import DocumentRequest, DocumentResponse

router = APIRouter(prefix="/api/v1/documents", tags=["Documents"])


@router.get(
    "",
    response_model=list[DocumentResponse],
    summary="Lister les CV",
    description="Retourne la liste des documents CV persistes.",
)
def list_documents(db: Session = Depends(get_db)):
    try:
        return db.scalars(select(CvDocument).order_by(CvDocument.created_at.desc())).all()
    except SQLAlchemyError as error:
        raise HTTPException(status_code=500, detail="Erreur de lecture PostgreSQL.") from error


@router.post(
    "",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Ajouter un CV",
    description="Ajoute les metadonnees et le texte extrait d'un CV.",
)
def create_document(payload: DocumentRequest, db: Session = Depends(get_db)):
    document = CvDocument(
        id=uuid.uuid4(),
        student_id=payload.student_id,
        file_name=payload.file_name,
        file_path=payload.file_path,
        file_size_bytes=payload.file_size_bytes,
        mime_type="application/pdf",
        extracted_text=payload.extracted_text,
        created_at=datetime.now(timezone.utc),
    )
    try:
        db.add(document)
        db.commit()
        db.refresh(document)
        return document
    except SQLAlchemyError as error:
        db.rollback()
        raise HTTPException(status_code=500, detail="Erreur de persistance en PostgreSQL.") from error
