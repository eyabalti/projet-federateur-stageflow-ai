from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class DocumentRequest(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")

    student_id: UUID
    file_name: str = Field(min_length=5, max_length=255)
    file_path: str = Field(min_length=5, max_length=500)
    file_size_bytes: int = Field(gt=0)
    extracted_text: str = Field(min_length=5)

    @model_validator(mode="after")
    def reject_blank_fields(self) -> "DocumentRequest":
        if not self.file_name.strip() or not self.file_path.strip() or not self.extracted_text.strip():
            raise ValueError("Les champs texte du document ne doivent pas etre vides.")
        return self


class DocumentResponse(BaseModel):
    id: UUID
    student_id: UUID
    file_name: str
    file_path: str
    file_size_bytes: int
