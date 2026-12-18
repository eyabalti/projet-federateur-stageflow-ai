from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class StrictModel(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class AnalysisRequest(StrictModel):
    application_id: UUID
    requested_by: UUID | None = None
    candidate_name: str = Field(min_length=1, max_length=150)
    offer_title: str = Field(min_length=5, max_length=200)
    cv_text: str = Field(min_length=5)
    offer_text: str = Field(min_length=5)

    @model_validator(mode="after")
    def reject_blank_text(self) -> "AnalysisRequest":
        if not self.candidate_name.strip():
            raise ValueError("candidate_name ne doit pas etre vide.")
        if not self.cv_text.strip():
            raise ValueError("cv_text ne doit pas etre vide.")
        if not self.offer_text.strip():
            raise ValueError("offer_text ne doit pas etre vide.")
        return self


class AnalysisResponse(StrictModel):
    id: UUID
    application_id: UUID
    score_total: int = Field(ge=0, le=100)
    score_competences: int = Field(ge=0, le=60)
    score_experiences: int = Field(ge=0, le=25)
    score_projects: int = Field(ge=0, le=10)
    score_formation: int = Field(ge=0, le=5)
    competences_communes: list[str]
    competences_manquantes: list[str]
    message: str
    latency_ms: int = Field(ge=0)
