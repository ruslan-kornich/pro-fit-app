from datetime import UTC, datetime, timedelta

from app.utils.workout_progress import (
    PerformedSet,
    PerformedWorkout,
    best_week_streak,
    calculate_progress,
    current_week_streak,
    experience_for_level,
    level_for_experience,
    set_experience,
)

MONDAY = datetime(2026, 12, 7, 10, tzinfo=UTC)


def workouts_in_weeks(*workouts_per_week: int) -> list[PerformedWorkout]:
    return [
        PerformedWorkout(started_at=MONDAY + timedelta(weeks=week, hours=hour), sets=())
        for week, count in enumerate(workouts_per_week)
        for hour in range(count)
    ]


def test_weight_increases_set_experience():
    bodyweight = PerformedSet("push_up", "chest", reps=12)
    weighted = PerformedSet("goblet_squat", "legs", reps=12, weight_kg=10)

    assert set_experience(bodyweight) == 12
    assert set_experience(weighted) == 18


def test_level_boundaries():
    assert [experience_for_level(level) for level in (1, 2, 3, 4)] == [0, 100, 300, 600]
    assert [level_for_experience(experience) for experience in (0, 99, 100, 299, 300)] == [1, 1, 2, 2, 3]


def test_running_week_does_not_break_the_streak():
    weeks = calculate_progress(workouts_in_weeks(2, 3, 1)).workouts_by_week

    assert current_week_streak(weeks, MONDAY + timedelta(weeks=2)) == 2
    assert current_week_streak(weeks, MONDAY + timedelta(weeks=3)) == 0


def test_best_streak_survives_a_missed_week():
    weeks = calculate_progress(workouts_in_weeks(2, 2, 2, 0, 2)).workouts_by_week

    assert best_week_streak(weeks) == 3


def test_achievement_values_count_matching_exercises_only():
    workout = PerformedWorkout(
        started_at=MONDAY,
        sets=(
            PerformedSet("push_up", "chest", reps=15),
            PerformedSet("push_up", "chest", reps=20),
            PerformedSet(None, "chest", reps=99),
            PerformedSet("goblet_squat", "legs", reps=10, weight_kg=12.5),
            PerformedSet("crunches", "core", reps=30),
        ),
    )

    values = calculate_progress([workout]).achievement_values

    assert values["push_ups"] == 35
    assert values["push_up_record"] == 20
    assert values["squats"] == 10
    assert values["core_reps"] == 30
    assert values["volume_kg"] == 125
    assert values["balanced_week"] == 3
