from datetime import datetime
from decimal import Decimal
from enum import StrEnum
from uuid import UUID

from sqlalchemy import DateTime, ForeignKey, Index, Integer, Numeric, String, text
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.config.db import Base
from app.models.exercises import ExerciseModel
from app.models.workout_plans import WorkoutPlanModel
from app.utils.model import CreatedUpdatedFieldsMixin, UUIDPrimaryKeyMixin


class WorkoutStatus(StrEnum):
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class CaloriesSource(StrEnum):
    AI = "ai"
    ESTIMATE = "estimate"


class WorkoutModel(Base, UUIDPrimaryKeyMixin, CreatedUpdatedFieldsMixin):
    __tablename__ = "workouts"

    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    plan_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("workout_plans.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    status: Mapped[str] = mapped_column(String(20), nullable=False, default=WorkoutStatus.IN_PROGRESS)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    paused_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    paused_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    note: Mapped[str | None] = mapped_column(String(500), nullable=True)
    calories_burned: Mapped[int | None] = mapped_column(Integer, nullable=True)
    calories_source: Mapped[str | None] = mapped_column(String(20), nullable=True)

    plan: Mapped[WorkoutPlanModel | None] = relationship(lazy="selectin")
    exercises: Mapped[list["WorkoutExerciseModel"]] = relationship(
        back_populates="workout",
        cascade="all, delete-orphan",
        order_by="WorkoutExerciseModel.position",
        lazy="selectin",
    )

    __table_args__ = (
        Index("ix_workouts_user_started_at", "user_id", "started_at"),
        Index(
            "ix_workouts_one_active_per_user",
            "user_id",
            unique=True,
            postgresql_where=text("status = 'in_progress'"),
        ),
    )


class WorkoutExerciseModel(Base, UUIDPrimaryKeyMixin, CreatedUpdatedFieldsMixin):
    __tablename__ = "workout_exercises"

    workout_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("workouts.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    exercise_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("exercises.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    workout: Mapped[WorkoutModel] = relationship(back_populates="exercises")
    exercise: Mapped[ExerciseModel] = relationship(lazy="selectin")
    sets: Mapped[list["WorkoutSetModel"]] = relationship(
        back_populates="workout_exercise",
        cascade="all, delete-orphan",
        order_by="WorkoutSetModel.position",
        lazy="selectin",
    )


class WorkoutSetModel(Base, UUIDPrimaryKeyMixin, CreatedUpdatedFieldsMixin):
    __tablename__ = "workout_sets"

    workout_exercise_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("workout_exercises.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    reps: Mapped[int | None] = mapped_column(Integer, nullable=True)
    weight_kg: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    paused_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    rest_started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    rest_finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    rest_paused_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")

    @property
    def is_running(self) -> bool:
        return self.started_at is not None and self.finished_at is None

    @property
    def is_resting(self) -> bool:
        return self.rest_started_at is not None and self.rest_finished_at is None

    workout_exercise: Mapped[WorkoutExerciseModel] = relationship(back_populates="sets")
