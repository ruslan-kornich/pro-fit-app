import logging

from app.models.profiles import ProfileModel
from app.models.workouts import CaloriesSource, WorkoutModel
from app.schemas.workouts import WorkoutCaloriesExerciseInput, WorkoutCaloriesInput, WorkoutCaloriesSetInput
from app.services.ai.base import AIProviderError
from app.services.ai_service import ai_service
from app.services.workout_mappers import active_seconds_between, exercise_display_name
from app.utils.workout_calories import estimate_calories_by_met, is_reasonable_calorie_estimate

logger = logging.getLogger(__name__)


def _optional_float(value) -> float | None:
    return float(value) if value is not None else None


def build_calories_input(workout: WorkoutModel, profile: ProfileModel | None) -> WorkoutCaloriesInput:
    exercises = []
    for block in workout.exercises:
        sets = [
            WorkoutCaloriesSetInput(
                reps=workout_set.reps,
                weight_kg=_optional_float(workout_set.weight_kg),
                duration_seconds=active_seconds_between(
                    workout_set.started_at, workout_set.finished_at, workout_set.paused_seconds
                ),
            )
            for workout_set in block.sets
            if workout_set.reps is not None
        ]
        if sets:
            exercises.append(WorkoutCaloriesExerciseInput(name=exercise_display_name(block.exercise), sets=sets))

    return WorkoutCaloriesInput(
        duration_seconds=active_seconds_between(workout.started_at, workout.finished_at, workout.paused_seconds) or 0,
        exercises=exercises,
        weight_kg=_optional_float(profile.weight) if profile else None,
        height_cm=_optional_float(profile.height) if profile else None,
        age_years=profile.age if profile else None,
        gender=profile.gender if profile else None,
    )


async def estimate_workout_calories(calories_input: WorkoutCaloriesInput) -> tuple[int, CaloriesSource]:
    try:
        estimate = await ai_service.estimate_workout_calories(calories_input)
        if is_reasonable_calorie_estimate(estimate.calories):
            return estimate.calories, CaloriesSource.AI
        logger.warning(f"AI workout calorie estimate out of range: {estimate.calories}")
    except AIProviderError as error:
        logger.error(f"AI workout calorie estimate failed, using MET fallback: {error}")

    fallback_calories = estimate_calories_by_met(calories_input.duration_seconds, calories_input.weight_kg)
    return fallback_calories, CaloriesSource.ESTIMATE
