from datetime import datetime
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.workout_plans import WorkoutPlanModel
from app.models.workouts import WorkoutModel, WorkoutStatus
from app.utils.repository import BaseRepository


class WorkoutPlanRepository(BaseRepository[WorkoutPlanModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(WorkoutPlanModel, session)

    async def list_for_user(self, user_id: UUID) -> list[WorkoutPlanModel]:
        statement = (
            select(WorkoutPlanModel)
            .where(WorkoutPlanModel.user_id == user_id)
            .order_by(WorkoutPlanModel.created_at, WorkoutPlanModel.id)
        )
        result = await self.session.execute(statement)
        return list(result.scalars().all())

    async def get_owned(self, user_id: UUID, plan_id: UUID) -> WorkoutPlanModel | None:
        statement = (
            select(WorkoutPlanModel)
            .where(WorkoutPlanModel.id == plan_id, WorkoutPlanModel.user_id == user_id)
            .execution_options(populate_existing=True)
        )
        result = await self.session.execute(statement)
        return result.scalar_one_or_none()

    async def get_last_completions(self, user_id: UUID) -> dict[UUID, datetime]:
        """Start time of the latest completed workout for every plan that was used."""
        statement = (
            select(WorkoutModel.plan_id, func.max(WorkoutModel.started_at))
            .where(
                WorkoutModel.user_id == user_id,
                WorkoutModel.plan_id.is_not(None),
                WorkoutModel.status == WorkoutStatus.COMPLETED,
            )
            .group_by(WorkoutModel.plan_id)
        )
        result = await self.session.execute(statement)
        return {row[0]: row[1] for row in result.all()}
