from datetime import datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.workout_plans import WorkoutPlanExerciseModel, WorkoutPlanModel
from app.repositories.exercise_repository import ExerciseRepository
from app.repositories.workout_plan_repository import WorkoutPlanRepository
from app.schemas.workout_plans import WorkoutPlanInput, WorkoutPlanResponse
from app.services.workout_mappers import build_exercise_response
from app.utils.exceptions import NotFoundException


def build_plan_response(plan: WorkoutPlanModel, last_completed_at: datetime | None) -> WorkoutPlanResponse:
    return WorkoutPlanResponse(
        id=plan.id,
        name=plan.name,
        exercises=[build_exercise_response(item.exercise) for item in plan.exercises],
        last_completed_at=last_completed_at,
    )


def build_plan_exercises(exercise_ids: list[UUID]) -> list[WorkoutPlanExerciseModel]:
    return [
        WorkoutPlanExerciseModel(exercise_id=exercise_id, position=position)
        for position, exercise_id in enumerate(exercise_ids)
    ]


class WorkoutPlanService:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.plan_repository = WorkoutPlanRepository(session)
        self.exercise_repository = ExerciseRepository(session)

    async def _get_owned_plan(self, user_id: UUID, plan_id: UUID) -> WorkoutPlanModel:
        plan = await self.plan_repository.get_owned(user_id, plan_id)
        if plan is None:
            raise NotFoundException("Workout plan not found")
        return plan

    async def _ensure_exercises_visible(self, user_id: UUID, exercise_ids: list[UUID]) -> None:
        visible_exercises = await self.exercise_repository.get_visible_many(user_id, set(exercise_ids))
        if len(visible_exercises) != len(exercise_ids):
            raise NotFoundException("Exercise not found")

    async def list_plans(self, user_id: UUID) -> list[WorkoutPlanResponse]:
        plans = await self.plan_repository.list_for_user(user_id)
        last_completions = await self.plan_repository.get_last_completions(user_id)
        return [build_plan_response(plan, last_completions.get(plan.id)) for plan in plans]

    async def get_plan(self, user_id: UUID, plan_id: UUID) -> WorkoutPlanResponse:
        plan = await self._get_owned_plan(user_id, plan_id)
        last_completions = await self.plan_repository.get_last_completions(user_id)
        return build_plan_response(plan, last_completions.get(plan.id))

    async def create_plan(self, user_id: UUID, data: WorkoutPlanInput) -> WorkoutPlanResponse:
        await self._ensure_exercises_visible(user_id, data.exercise_ids)
        plan = WorkoutPlanModel(user_id=user_id, name=data.name, exercises=build_plan_exercises(data.exercise_ids))
        self.session.add(plan)
        await self.session.commit()
        return await self.get_plan(user_id, plan.id)

    async def update_plan(self, user_id: UUID, plan_id: UUID, data: WorkoutPlanInput) -> WorkoutPlanResponse:
        plan = await self._get_owned_plan(user_id, plan_id)
        await self._ensure_exercises_visible(user_id, data.exercise_ids)
        plan.name = data.name
        plan.exercises = build_plan_exercises(data.exercise_ids)
        await self.session.commit()
        return await self.get_plan(user_id, plan_id)

    async def delete_plan(self, user_id: UUID, plan_id: UUID) -> None:
        plan = await self._get_owned_plan(user_id, plan_id)
        await self.plan_repository.delete(plan.id)
