"""Provider-agnostic contract for the AI backends used by the app."""

from abc import ABC, abstractmethod

from app.schemas.food import DishAnalysisResponse, FoodAnalysisResponse, RecommendationResponse
from app.schemas.profiles import AICalorieRecommendationResponse
from app.schemas.workouts import WorkoutCaloriesInput, WorkoutCaloriesResponse


class AIProviderError(Exception):
    """The provider call failed (network, auth, quota, refusal)."""


class AIParseError(AIProviderError):
    """The provider answered, but the answer was not usable JSON."""


class AIProvider(ABC):
    """Every provider exposes the same five operations with the same schemas."""

    name: str

    @abstractmethod
    def is_configured(self) -> bool: ...

    @abstractmethod
    async def analyze_food_photo(
        self,
        image_data: bytes,
        mime_type: str = "image/jpeg",
        language: str = "uk",
    ) -> FoodAnalysisResponse: ...

    @abstractmethod
    async def analyze_food_photo_detailed(
        self,
        image_data: bytes,
        mime_type: str = "image/jpeg",
        language: str = "uk",
    ) -> DishAnalysisResponse: ...

    @abstractmethod
    async def get_recommendations(
        self,
        daily_calories: int,
        daily_protein: float,
        daily_fat: float,
        daily_carbs: float,
        calorie_goal: int | None,
        recent_foods: list[str],
        language: str = "uk",
    ) -> RecommendationResponse: ...

    @abstractmethod
    async def get_calorie_recommendation(
        self,
        weight_kg: float | None,
        height_cm: float | None,
        age_years: int | None,
        gender: str | None,
        activity_level: float | None,
        goal: str,
        current_calorie_norm: int | None,
        language: str = "uk",
    ) -> AICalorieRecommendationResponse: ...

    @abstractmethod
    async def estimate_workout_calories(self, workout: WorkoutCaloriesInput) -> WorkoutCaloriesResponse: ...
