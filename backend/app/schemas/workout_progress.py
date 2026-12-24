from pydantic import BaseModel


class LevelResponse(BaseModel):
    level: int
    experience: int
    level_experience: int
    next_level_experience: int


class MuscleGroupProgressResponse(LevelResponse):
    muscle_group: str


class AchievementResponse(BaseModel):
    key: str
    value: int
    tier: int
    tiers_count: int
    next_target: int | None = None


class WorkoutProgressResponse(BaseModel):
    overall: LevelResponse
    muscle_groups: list[MuscleGroupProgressResponse]
    achievements: list[AchievementResponse]
    week_streak: int
    week_workouts: int
    weekly_goal: int


class UnlockedAchievementResponse(BaseModel):
    key: str
    tier: int
    target: int


class WorkoutRewardsResponse(BaseModel):
    experience: int
    previous_level: int
    level: int
    unlocked_achievements: list[UnlockedAchievementResponse]
