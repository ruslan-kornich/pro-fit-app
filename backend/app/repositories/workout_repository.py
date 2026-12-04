from datetime import UTC, date, datetime, time
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.workouts import WorkoutExerciseModel, WorkoutModel, WorkoutSetModel, WorkoutStatus
from app.utils.repository import BaseRepository


class WorkoutRepository(BaseRepository[WorkoutModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(WorkoutModel, session)

    async def get_owned(self, user_id: UUID, workout_id: UUID) -> WorkoutModel | None:
        statement = (
            select(WorkoutModel)
            .where(WorkoutModel.id == workout_id, WorkoutModel.user_id == user_id)
            .execution_options(populate_existing=True)
        )
        result = await self.session.execute(statement)
        return result.scalar_one_or_none()

    async def get_active(self, user_id: UUID) -> WorkoutModel | None:
        statement = (
            select(WorkoutModel)
            .where(WorkoutModel.user_id == user_id, WorkoutModel.status == WorkoutStatus.IN_PROGRESS)
            .execution_options(populate_existing=True)
        )
        result = await self.session.execute(statement)
        return result.scalar_one_or_none()

    async def list_for_user(
        self,
        user_id: UUID,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> list[WorkoutModel]:
        statement = select(WorkoutModel).where(WorkoutModel.user_id == user_id)
        if start_date:
            statement = statement.where(WorkoutModel.started_at >= datetime.combine(start_date, time.min, tzinfo=UTC))
        if end_date:
            statement = statement.where(WorkoutModel.started_at <= datetime.combine(end_date, time.max, tzinfo=UTC))
        statement = statement.order_by(WorkoutModel.started_at.desc())
        result = await self.session.execute(statement)
        return list(result.scalars().all())

    async def get_owned_workout_exercise(self, user_id: UUID, workout_exercise_id: UUID) -> WorkoutExerciseModel | None:
        statement = (
            select(WorkoutExerciseModel)
            .join(WorkoutModel, WorkoutModel.id == WorkoutExerciseModel.workout_id)
            .where(WorkoutExerciseModel.id == workout_exercise_id, WorkoutModel.user_id == user_id)
        )
        result = await self.session.execute(statement)
        return result.scalar_one_or_none()

    async def get_owned_set(self, user_id: UUID, set_id: UUID) -> tuple[WorkoutSetModel, UUID] | None:
        statement = (
            select(WorkoutSetModel, WorkoutExerciseModel.workout_id)
            .join(WorkoutExerciseModel, WorkoutExerciseModel.id == WorkoutSetModel.workout_exercise_id)
            .join(WorkoutModel, WorkoutModel.id == WorkoutExerciseModel.workout_id)
            .where(WorkoutSetModel.id == set_id, WorkoutModel.user_id == user_id)
        )
        row = (await self.session.execute(statement)).first()
        return (row[0], row[1]) if row else None

    async def get_running_set(self, workout_id: UUID) -> WorkoutSetModel | None:
        statement = (
            select(WorkoutSetModel)
            .join(WorkoutExerciseModel, WorkoutExerciseModel.id == WorkoutSetModel.workout_exercise_id)
            .where(
                WorkoutExerciseModel.workout_id == workout_id,
                WorkoutSetModel.started_at.is_not(None),
                WorkoutSetModel.finished_at.is_(None),
            )
            .limit(1)
        )
        result = await self.session.execute(statement)
        return result.scalars().first()

    async def next_set_position(self, workout_exercise_id: UUID) -> int:
        current_max = await self.session.scalar(
            select(func.max(WorkoutSetModel.position)).where(WorkoutSetModel.workout_exercise_id == workout_exercise_id)
        )
        return 0 if current_max is None else current_max + 1

    async def get_last_completed_block(
        self,
        user_id: UUID,
        exercise_id: UUID,
    ) -> tuple[WorkoutExerciseModel, datetime] | None:
        statement = (
            select(WorkoutExerciseModel, WorkoutModel.started_at)
            .join(WorkoutModel, WorkoutModel.id == WorkoutExerciseModel.workout_id)
            .where(
                WorkoutModel.user_id == user_id,
                WorkoutModel.status == WorkoutStatus.COMPLETED,
                WorkoutExerciseModel.exercise_id == exercise_id,
            )
            .order_by(WorkoutModel.started_at.desc(), WorkoutExerciseModel.position.desc())
            .limit(1)
        )
        row = (await self.session.execute(statement)).first()
        return (row[0], row[1]) if row else None
