from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.workouts import WorkoutModel, WorkoutStatus
from app.repositories.workout_repository import WorkoutRepository
from app.schemas.workout_progress import (
    AchievementResponse,
    LevelResponse,
    MuscleGroupProgressResponse,
    UnlockedAchievementResponse,
    WorkoutProgressResponse,
    WorkoutRewardsResponse,
)
from app.utils.exceptions import ConflictException, NotFoundException
from app.utils.workout_progress import (
    ACHIEVEMENT_TARGETS,
    MUSCLE_GROUPS,
    WEEKLY_GOAL,
    PerformedSet,
    PerformedWorkout,
    achievement_tier,
    calculate_progress,
    current_week_streak,
    experience_for_level,
    level_for_experience,
    week_start,
)


def to_performed_workout(workout: WorkoutModel) -> PerformedWorkout:
    return PerformedWorkout(
        started_at=workout.started_at,
        sets=tuple(
            PerformedSet(
                builtin_exercise=block.exercise.name if block.exercise.user_id is None else None,
                muscle_group=block.exercise.muscle_group,
                reps=workout_set.reps,
                weight_kg=float(workout_set.weight_kg or 0),
            )
            for block in workout.exercises
            for workout_set in block.sets
            if workout_set.reps is not None
        ),
    )


def build_level(experience: int) -> LevelResponse:
    level = level_for_experience(experience)
    return LevelResponse(
        level=level,
        experience=experience,
        level_experience=experience_for_level(level),
        next_level_experience=experience_for_level(level + 1),
    )


def build_achievement(key: str, value: int) -> AchievementResponse:
    targets = ACHIEVEMENT_TARGETS[key]
    tier = achievement_tier(key, value)
    return AchievementResponse(
        key=key,
        value=value,
        tier=tier,
        tiers_count=len(targets),
        next_target=targets[tier] if tier < len(targets) else None,
    )


class WorkoutProgressService:
    def __init__(self, session: AsyncSession):
        self.workout_repository = WorkoutRepository(session)

    async def _completed_workouts(self, user_id: UUID) -> list[WorkoutModel]:
        workouts = await self.workout_repository.list_for_user(user_id)
        return [workout for workout in workouts if workout.status == WorkoutStatus.COMPLETED]

    async def get_progress(self, user_id: UUID) -> WorkoutProgressResponse:
        now = datetime.now(UTC)
        progress = calculate_progress(map(to_performed_workout, await self._completed_workouts(user_id)))
        return WorkoutProgressResponse(
            overall=build_level(progress.experience),
            muscle_groups=[
                MuscleGroupProgressResponse(
                    muscle_group=muscle_group,
                    **build_level(progress.muscle_experience[muscle_group]).model_dump(),
                )
                for muscle_group in MUSCLE_GROUPS
            ],
            achievements=[build_achievement(key, value) for key, value in progress.achievement_values.items()],
            week_streak=current_week_streak(progress.workouts_by_week, now),
            week_workouts=progress.workouts_by_week[week_start(now)],
            weekly_goal=WEEKLY_GOAL,
        )

    async def get_rewards(self, user_id: UUID, workout_id: UUID) -> WorkoutRewardsResponse:
        """What this workout added on top of everything done before it."""
        workout = await self.workout_repository.get_owned(user_id, workout_id)
        if workout is None:
            raise NotFoundException("Workout not found")
        if workout.status != WorkoutStatus.COMPLETED:
            raise ConflictException("Only completed workouts have rewards")

        earlier_workouts = [
            to_performed_workout(other)
            for other in await self._completed_workouts(user_id)
            if (other.started_at, other.id) < (workout.started_at, workout.id)
        ]
        before = calculate_progress(earlier_workouts)
        after = calculate_progress([*earlier_workouts, to_performed_workout(workout)])

        unlocked_achievements = [
            UnlockedAchievementResponse(key=key, tier=tier, target=ACHIEVEMENT_TARGETS[key][tier - 1])
            for key, value in after.achievement_values.items()
            if (tier := achievement_tier(key, value)) > achievement_tier(key, before.achievement_values[key])
        ]
        return WorkoutRewardsResponse(
            experience=after.experience - before.experience,
            previous_level=level_for_experience(before.experience),
            level=level_for_experience(after.experience),
            unlocked_achievements=unlocked_achievements,
        )
