from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.db import get_db
from app.config.jwt import get_current_user_id
from app.schemas.workout_plans import WorkoutPlanInput, WorkoutPlanResponse
from app.services.workout_plan_service import WorkoutPlanService

router = APIRouter(prefix="/workout-plans", tags=["Workout plans"])


@router.get("", response_model=list[WorkoutPlanResponse])
async def list_plans(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutPlanService(db).list_plans(UUID(user_id))


@router.post("", response_model=WorkoutPlanResponse, status_code=status.HTTP_201_CREATED)
async def create_plan(
    data: WorkoutPlanInput,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutPlanService(db).create_plan(UUID(user_id), data)


@router.get("/{plan_id}", response_model=WorkoutPlanResponse)
async def get_plan(
    plan_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutPlanService(db).get_plan(UUID(user_id), plan_id)


@router.put("/{plan_id}", response_model=WorkoutPlanResponse)
async def update_plan(
    plan_id: UUID,
    data: WorkoutPlanInput,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutPlanService(db).update_plan(UUID(user_id), plan_id, data)


@router.delete("/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_plan(
    plan_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    await WorkoutPlanService(db).delete_plan(UUID(user_id), plan_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
