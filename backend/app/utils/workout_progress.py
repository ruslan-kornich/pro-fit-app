"""Experience, levels and achievements, always derived from the workout history.

Nothing here is stored, so editing or deleting a workout keeps the progress consistent.
"""

from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, timedelta

WORKOUT_BONUS_EXPERIENCE = 20
WEIGHT_KG_DOUBLING_EXPERIENCE = 20
LEVEL_STEP_EXPERIENCE = 100
WEEKLY_GOAL = 2

MUSCLE_GROUPS = ("chest", "back", "legs", "shoulders", "arms", "core")
SQUAT_EXERCISES = frozenset({"squat", "front_squat", "bodyweight_squat", "goblet_squat", "bulgarian_split_squat"})

ACHIEVEMENT_TARGETS: dict[str, tuple[int, ...]] = {
    "workouts": (1, 10, 25, 50, 100),
    "week_streak": (2, 4, 8, 26),
    "push_ups": (50, 250, 1000, 5000),
    "push_up_record": (10, 20, 30, 50),
    "squats": (100, 500, 2000, 10000),
    "core_reps": (100, 500, 2000, 10000),
    "volume_kg": (500, 5000, 25000, 100000),
    "balanced_week": (len(MUSCLE_GROUPS),),
}


@dataclass(frozen=True)
class PerformedSet:
    # None for custom exercises: their names are free text and must not match built-in keys.
    builtin_exercise: str | None
    muscle_group: str | None
    reps: int
    weight_kg: float = 0


@dataclass(frozen=True)
class PerformedWorkout:
    started_at: datetime
    sets: tuple[PerformedSet, ...]


@dataclass
class WorkoutProgress:
    experience: int = 0
    muscle_experience: Counter[str] = field(default_factory=Counter)
    achievement_values: dict[str, int] = field(default_factory=dict)
    workouts_by_week: Counter[date] = field(default_factory=Counter)


def set_experience(performed_set: PerformedSet) -> int:
    return round(performed_set.reps * (1 + performed_set.weight_kg / WEIGHT_KG_DOUBLING_EXPERIENCE))


def experience_for_level(level: int) -> int:
    """Total experience at which `level` starts; every level costs one step more than the previous one."""
    return LEVEL_STEP_EXPERIENCE * level * (level - 1) // 2


def level_for_experience(experience: int) -> int:
    level = 1
    while experience_for_level(level + 1) <= experience:
        level += 1
    return level


def achievement_tier(key: str, value: int) -> int:
    return sum(value >= target for target in ACHIEVEMENT_TARGETS[key])


def week_start(moment: datetime) -> date:
    day = moment.astimezone(UTC).date()
    return day - timedelta(days=day.weekday())


def best_week_streak(workouts_by_week: Counter[date]) -> int:
    best = current = 0
    previous_week: date | None = None
    for week in sorted(week for week, count in workouts_by_week.items() if count >= WEEKLY_GOAL):
        follows_previous = previous_week is not None and week - previous_week == timedelta(weeks=1)
        current = current + 1 if follows_previous else 1
        best = max(best, current)
        previous_week = week
    return best


def current_week_streak(workouts_by_week: Counter[date], now: datetime) -> int:
    """The running week extends the streak once its goal is met, but does not break it before it ends."""
    week = week_start(now)
    if workouts_by_week[week] < WEEKLY_GOAL:
        week -= timedelta(weeks=1)
    streak = 0
    while workouts_by_week[week] >= WEEKLY_GOAL:
        streak += 1
        week -= timedelta(weeks=1)
    return streak


def calculate_progress(workouts: Iterable[PerformedWorkout]) -> WorkoutProgress:
    progress = WorkoutProgress()
    muscle_groups_by_week: dict[date, set[str]] = {}
    push_ups = push_up_record = squats = core_reps = 0
    volume_kg = 0.0

    for workout in workouts:
        week = week_start(workout.started_at)
        progress.workouts_by_week[week] += 1
        progress.experience += WORKOUT_BONUS_EXPERIENCE
        week_muscle_groups = muscle_groups_by_week.setdefault(week, set())

        for performed_set in workout.sets:
            experience = set_experience(performed_set)
            progress.experience += experience
            volume_kg += performed_set.reps * performed_set.weight_kg
            if performed_set.muscle_group in MUSCLE_GROUPS:
                progress.muscle_experience[performed_set.muscle_group] += experience
                week_muscle_groups.add(performed_set.muscle_group)
            if performed_set.muscle_group == "core":
                core_reps += performed_set.reps
            if performed_set.builtin_exercise == "push_up":
                push_ups += performed_set.reps
                push_up_record = max(push_up_record, performed_set.reps)
            elif performed_set.builtin_exercise in SQUAT_EXERCISES:
                squats += performed_set.reps

    progress.achievement_values = {
        "workouts": progress.workouts_by_week.total(),
        "week_streak": best_week_streak(progress.workouts_by_week),
        "push_ups": push_ups,
        "push_up_record": push_up_record,
        "squats": squats,
        "core_reps": core_reps,
        "volume_kg": int(volume_kg),
        "balanced_week": max((len(groups) for groups in muscle_groups_by_week.values()), default=0),
    }
    return progress
