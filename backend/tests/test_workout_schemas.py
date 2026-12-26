import uuid
from datetime import UTC, datetime, timedelta

import pytest
from pydantic import ValidationError

from app.models.exercises import ExerciseModel
from app.models.workouts import WorkoutExerciseModel, WorkoutModel, WorkoutSetModel, WorkoutStatus
from app.schemas.workouts import ExerciseCreate, PastWorkoutCreate, WorkoutSetCreate
from app.services.workout_mappers import build_workout_response, exercise_display_name

SAMPLE_EXERCISES = [{"exercise_id": str(uuid.uuid4()), "sets": [{"reps": 5}]}]


def test_exercise_name_is_stripped_and_not_blank():
    assert ExerciseCreate(name="  Push-ups  ").name == "Push-ups"
    with pytest.raises(ValidationError):
        ExerciseCreate(name="   ")


def test_set_rejects_non_positive_reps_and_negative_weight():
    with pytest.raises(ValidationError):
        WorkoutSetCreate(reps=0)
    with pytest.raises(ValidationError):
        WorkoutSetCreate(reps=5, weight_kg=-1)


def test_past_workout_requires_finish_after_start():
    with pytest.raises(ValidationError):
        PastWorkoutCreate(
            started_at="2026-12-01T10:00:00",
            finished_at="2026-12-01T09:00:00",
            exercises=SAMPLE_EXERCISES,
        )


def test_past_workout_assumes_utc_for_naive_times():
    workout = PastWorkoutCreate(
        started_at="2026-12-01T10:00:00",
        finished_at="2026-12-01T11:00:00",
        exercises=SAMPLE_EXERCISES,
    )

    assert workout.started_at.tzinfo is not None


def test_workout_response_totals_ignore_running_sets():
    started_at = datetime(2026, 12, 1, 10, 0, tzinfo=UTC)
    exercise = ExerciseModel(id=uuid.uuid4(), name="push_up", user_id=None, muscle_group="chest")
    block = WorkoutExerciseModel(id=uuid.uuid4(), position=0, exercise=exercise)
    block.sets = [
        WorkoutSetModel(
            id=uuid.uuid4(),
            position=0,
            reps=20,
            started_at=started_at,
            finished_at=started_at + timedelta(seconds=40),
            paused_seconds=0,
            rest_paused_seconds=0,
        ),
        WorkoutSetModel(
            id=uuid.uuid4(),
            position=1,
            reps=None,
            started_at=started_at + timedelta(minutes=2),
            paused_seconds=0,
            rest_paused_seconds=0,
        ),
    ]
    workout = WorkoutModel(
        id=uuid.uuid4(),
        status=WorkoutStatus.COMPLETED,
        started_at=started_at,
        finished_at=started_at + timedelta(hours=1, minutes=12),
        paused_seconds=0,
    )
    workout.exercises = [block]

    response = build_workout_response(workout)

    assert (response.exercises_count, response.sets_count, response.total_reps) == (1, 1, 20)
    assert response.duration_seconds == 4320
    assert response.exercises[0].sets[0].duration_seconds == 40
    assert response.exercises[0].exercise.is_custom is False


def test_display_name_humanizes_builtin_keys_only():
    assert exercise_display_name(ExerciseModel(name="bench_press", user_id=None)) == "bench press"
    assert exercise_display_name(ExerciseModel(name="My_press", user_id=uuid.uuid4())) == "My_press"
