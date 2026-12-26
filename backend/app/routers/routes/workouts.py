from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.db import get_db
from app.config.jwt import get_current_user_id
from app.schemas.workout_progress import WorkoutProgressResponse, WorkoutRewardsResponse
from app.schemas.workouts import (
    ExerciseCreate,
    ExerciseResponse,
    ExerciseUpdate,
    LastExerciseResultResponse,
    PastWorkoutCreate,
    WorkoutExerciseAdd,
    WorkoutListResponse,
    WorkoutResponse,
    WorkoutSetCreate,
    WorkoutSetUpdate,
    WorkoutStart,
    WorkoutUpdate,
)
from app.services.exercise_service import ExerciseService
from app.services.workout_progress_service import WorkoutProgressService
from app.services.workout_service import WorkoutService

router = APIRouter(prefix="/workouts", tags=["Workouts"])


@router.get("/exercises", response_model=list[ExerciseResponse])
async def list_exercises(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await ExerciseService(db).list_exercises(UUID(user_id))


@router.post("/exercises", response_model=ExerciseResponse, status_code=status.HTTP_201_CREATED)
async def create_exercise(
    data: ExerciseCreate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await ExerciseService(db).create_exercise(UUID(user_id), data)


@router.patch("/exercises/{exercise_id}", response_model=ExerciseResponse)
async def update_exercise(
    exercise_id: UUID,
    data: ExerciseUpdate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await ExerciseService(db).update_exercise(UUID(user_id), exercise_id, data)


@router.delete("/exercises/{exercise_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_exercise(
    exercise_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    await ExerciseService(db).delete_exercise(UUID(user_id), exercise_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/exercises/{exercise_id}/last", response_model=LastExerciseResultResponse | None)
async def get_last_exercise_result(
    exercise_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).get_last_exercise_result(UUID(user_id), exercise_id)


@router.post("/start", response_model=WorkoutResponse, status_code=status.HTTP_201_CREATED)
async def start_workout(
    data: WorkoutStart | None = None,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    start_data = data or WorkoutStart()
    return await WorkoutService(db).start_workout(UUID(user_id), start_data.exercise_ids, start_data.plan_id)


@router.get("/active", response_model=WorkoutResponse | None)
async def get_active_workout(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).get_active_workout(UUID(user_id))


@router.get("/progress", response_model=WorkoutProgressResponse)
async def get_workout_progress(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutProgressService(db).get_progress(UUID(user_id))


@router.get("/{workout_id}/rewards", response_model=WorkoutRewardsResponse)
async def get_workout_rewards(
    workout_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutProgressService(db).get_rewards(UUID(user_id), workout_id)


@router.post(
    "/exercises-in-workout/{workout_exercise_id}/sets",
    response_model=WorkoutResponse,
    status_code=status.HTTP_201_CREATED,
)
async def add_set(
    workout_exercise_id: UUID,
    data: WorkoutSetCreate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).add_set(UUID(user_id), workout_exercise_id, data)


@router.post("/exercises-in-workout/{workout_exercise_id}/finish", response_model=WorkoutResponse)
async def finish_exercise(
    workout_exercise_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).finish_exercise(UUID(user_id), workout_exercise_id)


@router.post("/sets/{set_id}/finish", response_model=WorkoutResponse)
async def finish_set(
    set_id: UUID,
    data: WorkoutSetUpdate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).finish_set(UUID(user_id), set_id, data)


@router.patch("/sets/{set_id}", response_model=WorkoutResponse)
async def update_set(
    set_id: UUID,
    data: WorkoutSetUpdate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).update_set(UUID(user_id), set_id, data)


@router.delete("/sets/{set_id}", response_model=WorkoutResponse)
async def delete_set(
    set_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).delete_set(UUID(user_id), set_id)


@router.post("/{workout_id}/pause", response_model=WorkoutResponse)
async def pause_workout(
    workout_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).pause_workout(UUID(user_id), workout_id)


@router.post("/{workout_id}/resume", response_model=WorkoutResponse)
async def resume_workout(
    workout_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).resume_workout(UUID(user_id), workout_id)


@router.post("/{workout_id}/finish", response_model=WorkoutResponse)
async def finish_workout(
    workout_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).finish_workout(UUID(user_id), workout_id)


@router.post("/{workout_id}/exercises", response_model=WorkoutResponse, status_code=status.HTTP_201_CREATED)
async def add_workout_exercise(
    workout_id: UUID,
    data: WorkoutExerciseAdd,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).add_exercise(UUID(user_id), workout_id, data.exercise_id)


@router.delete("/{workout_id}/exercises/{workout_exercise_id}", response_model=WorkoutResponse)
async def remove_workout_exercise(
    workout_id: UUID,
    workout_exercise_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).remove_exercise(UUID(user_id), workout_id, workout_exercise_id)


@router.post("", response_model=WorkoutResponse, status_code=status.HTTP_201_CREATED)
async def create_past_workout(
    data: PastWorkoutCreate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).create_past_workout(UUID(user_id), data)


@router.get("", response_model=WorkoutListResponse)
async def list_workouts(
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).list_workouts(UUID(user_id), start_date, end_date)


@router.get("/{workout_id}", response_model=WorkoutResponse)
async def get_workout(
    workout_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).get_workout(UUID(user_id), workout_id)


@router.patch("/{workout_id}", response_model=WorkoutResponse)
async def update_workout(
    workout_id: UUID,
    data: WorkoutUpdate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).update_workout(UUID(user_id), workout_id, data)


@router.delete("/{workout_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_workout(
    workout_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    await WorkoutService(db).delete_workout(UUID(user_id), workout_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{workout_id}/recalculate-calories", response_model=WorkoutResponse)
async def recalculate_workout_calories(
    workout_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await WorkoutService(db).recalculate_calories(UUID(user_id), workout_id)
