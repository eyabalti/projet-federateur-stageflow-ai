from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class AnalysisHistoryResponse(BaseModel):
    id: UUID
    application_id: UUID | None
    model_version: str
    status: str
    score_total: int | None
    score_skills: int | None
    score_experience: int | None
    score_projects: int | None
    score_education: int | None
    structured_output: dict
    latency_ms: int | None
    created_at: datetime
