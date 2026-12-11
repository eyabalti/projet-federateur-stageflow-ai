from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


Category = Literal["competences", "experiences", "projets", "formation"]


class StrictModel(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class AnalysisInput(StrictModel):
    cv_path: Path
    offer_path: Path
    rubric_path: Path
    candidate_name: str = Field(min_length=1)
    offer_title: str = Field(min_length=1)

    @model_validator(mode="after")
    def check_required_text(self) -> "AnalysisInput":
        if not self.candidate_name.strip():
            raise ValueError("Le nom du candidat est obligatoire.")
        if not self.offer_title.strip():
            raise ValueError("Le titre de l'offre est obligatoire.")
        return self


class CriterionResult(StrictModel):
    category: Category
    name: str = Field(min_length=1)
    max_points: float = Field(ge=0)
    awarded_points: float = Field(ge=0)
    evidence: list[str] = Field(default_factory=list)
    explanation: str = Field(min_length=1)

    @model_validator(mode="after")
    def check_awarded_points(self) -> "CriterionResult":
        if self.awarded_points > self.max_points:
            raise ValueError("Les points attribués dépassent le maximum du critère.")
        return self


class AIAnalysisResult(StrictModel):
    candidate_name: str = Field(min_length=1)
    offer_title: str = Field(min_length=1)
    rubric_name: str = Field(min_length=1)
    rubric_version: int = Field(ge=1)
    model_version: str = Field(min_length=1)
    score_competences: float = Field(ge=0, le=60)
    score_experiences: float = Field(ge=0, le=25)
    score_projets: float = Field(ge=0, le=10)
    score_formation: float = Field(ge=0, le=5)
    score_total: float = Field(ge=0, le=100)
    competences_presentes: list[str] = Field(default_factory=list)
    competences_manquantes: list[str] = Field(default_factory=list)
    details: list[CriterionResult] = Field(default_factory=list)
    similarity_score: float = Field(ge=0, le=1)
    latency_ms: float = Field(ge=0)

    @model_validator(mode="after")
    def check_score_consistency(self) -> "AIAnalysisResult":
        category_scores = {
            "competences": self.score_competences,
            "experiences": self.score_experiences,
            "projets": self.score_projets,
            "formation": self.score_formation,
        }
        category_maxima = {
            "competences": 60,
            "experiences": 25,
            "projets": 10,
            "formation": 5,
        }
        calculated_total = sum(category_scores.values())

        if abs(calculated_total - self.score_total) > 0.001:
            raise ValueError("Le score total est incorrect.")

        for category, expected_maximum in category_maxima.items():
            category_details = [
                detail for detail in self.details if detail.category == category
            ]
            maximum = sum(detail.max_points for detail in category_details)
            awarded = sum(detail.awarded_points for detail in category_details)

            if abs(maximum - expected_maximum) > 0.001:
                raise ValueError(
                    f"Les critères de {category} doivent totaliser "
                    f"{expected_maximum} points."
                )
            if abs(awarded - category_scores[category]) > 0.001:
                raise ValueError(
                    f"Le score détaillé de {category} ne correspond pas au score."
                )

        return self
