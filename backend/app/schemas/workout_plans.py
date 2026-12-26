from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.schemas.workouts import ExerciseResponse


class WorkoutPlanInput(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    exercise_ids: list[UUID] = Field(..., min_length=1, max_length=50)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Name must not be blank")
        return stripped

    @field_validator("exercise_ids")
    @classmethod
    def reject_duplicates(cls, value: list[UUID]) -> list[UUID]:
        if len(set(value)) != len(value):
            raise ValueError("Exercises must not repeat")
        return value


class WorkoutPlanResponse(BaseModel):
    id: UUID
    name: str
    exercises: list[ExerciseResponse]
    last_completed_at: datetime | None = None
