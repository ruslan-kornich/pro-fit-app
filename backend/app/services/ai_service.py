"""Entry point for every AI call: runs the configured provider, falls back on failure.

`AI_PROVIDER` picks the primary provider, `AI_FALLBACK_PROVIDER` the one used when
the primary raises. When both fail on a parsing problem the caller still gets a
usable low-confidence answer; a transport or quota failure is raised.
"""

import logging
from collections.abc import Awaitable, Callable
from typing import TypeVar

from app.config.settings import settings
from app.schemas.food import DishAnalysisResponse, FoodAnalysisResponse, RecommendationResponse
from app.schemas.profiles import AICalorieRecommendationResponse
from app.schemas.workouts import WorkoutCaloriesInput, WorkoutCaloriesResponse
from app.services.ai.base import AIParseError, AIProvider, AIProviderError
from app.services.ai.parsing import (
    fallback_calorie_recommendation,
    fallback_dish_analysis,
    fallback_food_analysis,
    fallback_recommendations,
    raise_unparsable_workout_calories,
)
from app.services.gemini_service import gemini_service
from app.services.openai_service import openai_service

logger = logging.getLogger(__name__)

ResponseType = TypeVar("ResponseType")

PROVIDERS: dict[str, AIProvider] = {
    openai_service.name: openai_service,
    gemini_service.name: gemini_service,
}


class AIService:
    def get_provider(self, name: str) -> AIProvider:
        provider = PROVIDERS.get(name.strip().lower())
        if provider is None:
            raise AIProviderError(f"Unknown AI provider '{name}', expected one of {sorted(PROVIDERS)}")
        return provider

    def provider_chain(self, provider_name: str | None = None) -> list[AIProvider]:
        """Primary provider first, then the fallback when it is a different, usable one."""
        chain = [self.get_provider(provider_name or settings.AI_PROVIDER)]

        fallback_name = (settings.AI_FALLBACK_PROVIDER or "").strip().lower()
        if fallback_name and fallback_name != chain[0].name:
            fallback = PROVIDERS.get(fallback_name)
            if fallback is not None:
                chain.append(fallback)

        return chain

    async def _run(
        self,
        operation: str,
        call: Callable[[AIProvider], Awaitable[ResponseType]],
        parse_fallback: Callable[[], ResponseType],
        provider_name: str | None = None,
    ) -> ResponseType:
        last_error: AIProviderError | None = None

        for provider in self.provider_chain(provider_name):
            if not provider.is_configured():
                logger.warning(f"Skipping provider '{provider.name}' for {operation}: no API key configured")
                continue
            try:
                return await call(provider)
            except AIProviderError as error:
                last_error = error
                logger.error(f"Provider '{provider.name}' failed on {operation}: {error}")

        if last_error is None:
            raise AIProviderError(f"No configured AI provider available for {operation}")
        if isinstance(last_error, AIParseError):
            logger.warning(f"All providers returned unparsable output for {operation}, using static fallback")
            return parse_fallback()
        raise last_error

    async def analyze_food_photo(
        self,
        image_data: bytes,
        mime_type: str = "image/jpeg",
        language: str = "uk",
        provider_name: str | None = None,
    ) -> FoodAnalysisResponse:
        return await self._run(
            operation="analyze_food_photo",
            call=lambda provider: provider.analyze_food_photo(
                image_data=image_data,
                mime_type=mime_type,
                language=language,
            ),
            parse_fallback=fallback_food_analysis,
            provider_name=provider_name,
        )

    async def analyze_food_photo_detailed(
        self,
        image_data: bytes,
        mime_type: str = "image/jpeg",
        language: str = "uk",
        provider_name: str | None = None,
    ) -> DishAnalysisResponse:
        return await self._run(
            operation="analyze_food_photo_detailed",
            call=lambda provider: provider.analyze_food_photo_detailed(
                image_data=image_data,
                mime_type=mime_type,
                language=language,
            ),
            parse_fallback=fallback_dish_analysis,
            provider_name=provider_name,
        )

    async def get_recommendations(
        self,
        daily_calories: int,
        daily_protein: float,
        daily_fat: float,
        daily_carbs: float,
        calorie_goal: int | None,
        recent_foods: list[str],
        language: str = "uk",
        provider_name: str | None = None,
    ) -> RecommendationResponse:
        return await self._run(
            operation="get_recommendations",
            call=lambda provider: provider.get_recommendations(
                daily_calories=daily_calories,
                daily_protein=daily_protein,
                daily_fat=daily_fat,
                daily_carbs=daily_carbs,
                calorie_goal=calorie_goal,
                recent_foods=recent_foods,
                language=language,
            ),
            parse_fallback=fallback_recommendations,
            provider_name=provider_name,
        )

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
        provider_name: str | None = None,
    ) -> AICalorieRecommendationResponse:
        return await self._run(
            operation="get_calorie_recommendation",
            call=lambda provider: provider.get_calorie_recommendation(
                weight_kg=weight_kg,
                height_cm=height_cm,
                age_years=age_years,
                gender=gender,
                activity_level=activity_level,
                goal=goal,
                current_calorie_norm=current_calorie_norm,
                language=language,
            ),
            parse_fallback=fallback_calorie_recommendation,
            provider_name=provider_name,
        )

    async def estimate_workout_calories(
        self,
        workout: WorkoutCaloriesInput,
        provider_name: str | None = None,
    ) -> WorkoutCaloriesResponse:
        return await self._run(
            operation="estimate_workout_calories",
            call=lambda provider: provider.estimate_workout_calories(workout),
            parse_fallback=raise_unparsable_workout_calories,
            provider_name=provider_name,
        )


ai_service = AIService()
