from datetime import datetime
from uuid import UUID

from sqlalchemy import exists, func, or_, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.exercises import ExerciseModel
from app.models.workouts import WorkoutExerciseModel, WorkoutModel
from app.utils.exercise_catalog import builtin_exercise_rows
from app.utils.repository import BaseRepository


def visible_to(user_id: UUID):
    return or_(ExerciseModel.user_id.is_(None), ExerciseModel.user_id == user_id)


class ExerciseRepository(BaseRepository[ExerciseModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(ExerciseModel, session)

    async def seed_builtins(self) -> None:
        statement = pg_insert(ExerciseModel).values(builtin_exercise_rows()).on_conflict_do_nothing()
        await self.session.execute(statement)
        await self.session.commit()

    async def list_visible_with_last_use(self, user_id: UUID) -> list[tuple[ExerciseModel, datetime | None]]:
        last_use = (
            select(
                WorkoutExerciseModel.exercise_id,
                func.max(WorkoutModel.started_at).label("last_used_at"),
            )
            .join(WorkoutModel, WorkoutModel.id == WorkoutExerciseModel.workout_id)
            .where(WorkoutModel.user_id == user_id)
            .group_by(WorkoutExerciseModel.exercise_id)
            .subquery()
        )
        statement = (
            select(ExerciseModel, last_use.c.last_used_at)
            .outerjoin(last_use, last_use.c.exercise_id == ExerciseModel.id)
            .where(visible_to(user_id))
            .order_by(ExerciseModel.name)
        )
        result = await self.session.execute(statement)
        return [(row[0], row[1]) for row in result.all()]

    async def get_visible(self, user_id: UUID, exercise_id: UUID) -> ExerciseModel | None:
        statement = select(ExerciseModel).where(ExerciseModel.id == exercise_id, visible_to(user_id))
        result = await self.session.execute(statement)
        return result.scalar_one_or_none()

    async def get_visible_many(self, user_id: UUID, exercise_ids: set[UUID]) -> list[ExerciseModel]:
        statement = select(ExerciseModel).where(ExerciseModel.id.in_(exercise_ids), visible_to(user_id))
        result = await self.session.execute(statement)
        return list(result.scalars().all())

    async def get_owned(self, user_id: UUID, exercise_id: UUID) -> ExerciseModel | None:
        statement = select(ExerciseModel).where(ExerciseModel.id == exercise_id, ExerciseModel.user_id == user_id)
        result = await self.session.execute(statement)
        return result.scalar_one_or_none()

    async def find_owned_by_name(
        self,
        user_id: UUID,
        name: str,
        exclude_id: UUID | None = None,
    ) -> ExerciseModel | None:
        statement = select(ExerciseModel).where(
            ExerciseModel.user_id == user_id,
            func.lower(ExerciseModel.name) == name.lower(),
        )
        if exclude_id is not None:
            statement = statement.where(ExerciseModel.id != exclude_id)
        result = await self.session.execute(statement)
        return result.scalars().first()

    async def is_used(self, exercise_id: UUID) -> bool:
        statement = select(exists().where(WorkoutExerciseModel.exercise_id == exercise_id))
        return bool(await self.session.scalar(statement))
