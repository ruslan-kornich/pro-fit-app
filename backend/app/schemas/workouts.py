from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator

MuscleGroup = Literal["chest", "back", "legs", "shoulders", "arms", "core", "full_body"]
WorkoutStatusValue = Literal["in_progress", "completed"]
CaloriesSourceValue = Literal["ai", "estimate"]

MAX_REPS = 1000
MAX_WEIGHT_KG = 1000


def ensure_timezone(value: datetime | None) -> datetime | None:
    if value is not None and value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value


def clean_exercise_name(value: str | None) -> str | None:
    if value is None:
        return None
    stripped = value.strip()
    if not stripped:
        raise ValueError("Name must not be blank")
    return stripped


class ExerciseCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    muscle_group: MuscleGroup | None = None

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str | None) -> str | None:
        return clean_exercise_name(value)


class ExerciseUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=100)
    muscle_group: MuscleGroup | None = None

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str | None) -> str | None:
        return clean_exercise_name(value)


class ExerciseResponse(BaseModel):
    id: UUID
    name: str
    muscle_group: str | None = None
    is_custom: bool
    last_used_at: datetime | None = None


class WorkoutSetCreate(BaseModel):
    reps: int | None = Field(None, gt=0, le=MAX_REPS)
    weight_kg: float | None = Field(None, ge=0, le=MAX_WEIGHT_KG)


class WorkoutSetUpdate(BaseModel):
    reps: int | None = Field(None, gt=0, le=MAX_REPS)
    weight_kg: float | None = Field(None, ge=0, le=MAX_WEIGHT_KG)


class WorkoutSetResponse(BaseModel):
    id: UUID
    position: int
    reps: int | None = None
    weight_kg: float | None = None
    started_at: datetime | None = None
    finished_at: datetime | None = None
    paused_seconds: int = 0
    duration_seconds: int | None = None
    rest_started_at: datetime | None = None
    rest_finished_at: datetime | None = None
    rest_paused_seconds: int = 0
    rest_seconds: int | None = None


class WorkoutStart(BaseModel):
    exercise_ids: list[UUID] = Field(default_factory=list, max_length=50)
    plan_id: UUID | None = None

    @model_validator(mode="after")
    def check_single_source(self) -> "WorkoutStart":
        if self.plan_id is not None and self.exercise_ids:
            raise ValueError("Pass either plan_id or exercise_ids")
        return self


class WorkoutExerciseAdd(BaseModel):
    exercise_id: UUID


class WorkoutExerciseResponse(BaseModel):
    id: UUID
    position: int
    finished_at: datetime | None = None
    exercise: ExerciseResponse
    sets: list[WorkoutSetResponse]
    total_sets: int
    total_reps: int


class WorkoutSummaryResponse(BaseModel):
    id: UUID
    plan_id: UUID | None = None
    plan_name: str | None = None
    status: WorkoutStatusValue
    started_at: datetime
    finished_at: datetime | None = None
    paused_at: datetime | None = None
    paused_seconds: int = 0
    note: str | None = None
    calories_burned: int | None = None
    calories_source: CaloriesSourceValue | None = None
    duration_seconds: int | None = None
    exercises_count: int
    sets_count: int
    total_reps: int


class WorkoutResponse(WorkoutSummaryResponse):
    exercises: list[WorkoutExerciseResponse]


class WorkoutListResponse(BaseModel):
    workouts: list[WorkoutSummaryResponse]


class LastExerciseResultResponse(BaseModel):
    workout_id: UUID
    workout_started_at: datetime
    sets: list[WorkoutSetResponse]


class WorkoutUpdate(BaseModel):
    started_at: datetime | None = None
    finished_at: datetime | None = None
    note: str | None = Field(None, max_length=500)

    @field_validator("started_at", "finished_at")
    @classmethod
    def assume_utc(cls, value: datetime | None) -> datetime | None:
        return ensure_timezone(value)


class PastWorkoutSetInput(BaseModel):
    reps: int = Field(..., gt=0, le=MAX_REPS)
    weight_kg: float | None = Field(None, ge=0, le=MAX_WEIGHT_KG)


class PastWorkoutExerciseInput(BaseModel):
    exercise_id: UUID
    sets: list[PastWorkoutSetInput] = Field(..., min_length=1, max_length=100)


class PastWorkoutCreate(BaseModel):
    started_at: datetime
    finished_at: datetime
    note: str | None = Field(None, max_length=500)
    exercises: list[PastWorkoutExerciseInput] = Field(..., min_length=1, max_length=50)

    @field_validator("started_at", "finished_at")
    @classmethod
    def assume_utc(cls, value: datetime | None) -> datetime | None:
        return ensure_timezone(value)

    @model_validator(mode="after")
    def check_time_order(self) -> "PastWorkoutCreate":
        if self.finished_at <= self.started_at:
            raise ValueError("finished_at must be after started_at")
        return self


class WorkoutCaloriesSetInput(BaseModel):
    reps: int
    weight_kg: float | None = None
    duration_seconds: int | None = None


class WorkoutCaloriesExerciseInput(BaseModel):
    name: str
    sets: list[WorkoutCaloriesSetInput]


class WorkoutCaloriesInput(BaseModel):
    duration_seconds: int
    exercises: list[WorkoutCaloriesExerciseInput]
    weight_kg: float | None = None
    height_cm: float | None = None
    age_years: int | None = None
    gender: str | None = None


class WorkoutCaloriesResponse(BaseModel):
    calories: int
