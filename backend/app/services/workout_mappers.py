from datetime import datetime

from app.models.exercises import ExerciseModel
from app.models.workouts import WorkoutExerciseModel, WorkoutModel, WorkoutSetModel
from app.schemas.workouts import (
    ExerciseResponse,
    WorkoutExerciseResponse,
    WorkoutResponse,
    WorkoutSetResponse,
    WorkoutSummaryResponse,
)


def seconds_between(start: datetime | None, end: datetime | None) -> int | None:
    if start is None or end is None:
        return None
    return max(0, int((end - start).total_seconds()))


def active_seconds_between(start: datetime | None, end: datetime | None, paused_seconds: int) -> int | None:
    total_seconds = seconds_between(start, end)
    return None if total_seconds is None else max(0, total_seconds - paused_seconds)


def exercise_display_name(exercise: ExerciseModel) -> str:
    """English name for AI prompts: built-in keys are humanized, custom names kept as typed."""
    if exercise.user_id is None:
        return exercise.name.replace("_", " ")
    return exercise.name


def build_exercise_response(exercise: ExerciseModel, last_used_at: datetime | None = None) -> ExerciseResponse:
    return ExerciseResponse(
        id=exercise.id,
        name=exercise.name,
        muscle_group=exercise.muscle_group,
        is_custom=exercise.user_id is not None,
        last_used_at=last_used_at,
    )


def build_set_response(workout_set: WorkoutSetModel) -> WorkoutSetResponse:
    return WorkoutSetResponse(
        id=workout_set.id,
        position=workout_set.position,
        reps=workout_set.reps,
        weight_kg=float(workout_set.weight_kg) if workout_set.weight_kg is not None else None,
        started_at=workout_set.started_at,
        finished_at=workout_set.finished_at,
        paused_seconds=workout_set.paused_seconds,
        duration_seconds=active_seconds_between(
            workout_set.started_at, workout_set.finished_at, workout_set.paused_seconds
        ),
        rest_started_at=workout_set.rest_started_at,
        rest_finished_at=workout_set.rest_finished_at,
        rest_paused_seconds=workout_set.rest_paused_seconds,
        rest_seconds=active_seconds_between(
            workout_set.rest_started_at, workout_set.rest_finished_at, workout_set.rest_paused_seconds
        ),
    )


def build_workout_exercise_response(block: WorkoutExerciseModel) -> WorkoutExerciseResponse:
    sets = [build_set_response(workout_set) for workout_set in block.sets]
    finished_sets = [workout_set for workout_set in sets if workout_set.reps is not None]
    return WorkoutExerciseResponse(
        id=block.id,
        position=block.position,
        finished_at=block.finished_at,
        exercise=build_exercise_response(block.exercise),
        sets=sets,
        total_sets=len(finished_sets),
        total_reps=sum(workout_set.reps or 0 for workout_set in finished_sets),
    )


def build_workout_summary(workout: WorkoutModel) -> WorkoutSummaryResponse:
    finished_sets = [
        workout_set for block in workout.exercises for workout_set in block.sets if workout_set.reps is not None
    ]
    return WorkoutSummaryResponse(
        id=workout.id,
        plan_id=workout.plan_id,
        plan_name=workout.plan.name if workout.plan else None,
        status=workout.status,
        started_at=workout.started_at,
        finished_at=workout.finished_at,
        paused_at=workout.paused_at,
        paused_seconds=workout.paused_seconds,
        note=workout.note,
        calories_burned=workout.calories_burned,
        calories_source=workout.calories_source,
        duration_seconds=active_seconds_between(workout.started_at, workout.finished_at, workout.paused_seconds),
        exercises_count=len(workout.exercises),
        sets_count=len(finished_sets),
        total_reps=sum(workout_set.reps or 0 for workout_set in finished_sets),
    )


def build_workout_response(workout: WorkoutModel) -> WorkoutResponse:
    return WorkoutResponse(
        **build_workout_summary(workout).model_dump(),
        exercises=[build_workout_exercise_response(block) for block in workout.exercises],
    )
