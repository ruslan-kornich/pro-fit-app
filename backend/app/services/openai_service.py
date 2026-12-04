"""OpenAI provider. Kept as the default and as the fallback for other providers."""

import base64
import logging

from openai import AsyncOpenAI

from app.config.settings import settings
from app.schemas.food import DishAnalysisResponse, FoodAnalysisResponse, RecommendationResponse
from app.schemas.profiles import AICalorieRecommendationResponse
from app.schemas.workouts import WorkoutCaloriesInput, WorkoutCaloriesResponse
from app.services.ai import prompts
from app.services.ai.base import AIProvider, AIProviderError
from app.services.ai.parsing import (
    build_calorie_recommendation_response,
    build_dish_analysis_response,
    build_food_analysis_response,
    build_recommendation_response,
    build_workout_calories_response,
    extract_json_from_response,
    parse_json_payload,
)
from app.services.ai.prompts import get_language_instruction

logger = logging.getLogger(__name__)

__all__ = ["OpenAIService", "openai_service", "extract_json_from_response", "get_language_instruction"]


class OpenAIService(AIProvider):
    name = "openai"

    def __init__(self):
        self.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    def is_configured(self) -> bool:
        return bool(settings.OPENAI_API_KEY)

    async def _complete(
        self,
        model: str,
        messages: list[dict],
        max_completion_tokens: int,
        reasoning_effort: str,
    ) -> str:
        reasoning_options = {"reasoning_effort": reasoning_effort} if reasoning_effort else {}
        try:
            response = await self.client.chat.completions.create(
                model=model,
                messages=messages,
                max_completion_tokens=max_completion_tokens,
                **reasoning_options,
            )
        except Exception as error:
            raise AIProviderError(f"OpenAI API error: {error}") from error

        return (response.choices[0].message.content or "").strip()

    def _image_message(self, prompt: str, image_data: bytes, mime_type: str) -> dict:
        base64_image = base64.b64encode(image_data).decode("utf-8")
        return {
            "role": "user",
            "content": [
                {"type": "text", "text": prompt},
                {
                    "type": "image_url",
                    "image_url": {
                        "url": f"data:{mime_type};base64,{base64_image}",
                        "detail": "high",
                    },
                },
            ],
        }

    async def analyze_food_photo(
        self,
        image_data: bytes,
        mime_type: str = "image/jpeg",
        language: str = "uk",
    ) -> FoodAnalysisResponse:
        content = await self._complete(
            model=settings.OPENAI_VISION_MODEL,
            reasoning_effort=settings.OPENAI_VISION_REASONING_EFFORT,
            messages=[self._image_message(prompts.build_quick_analysis_prompt(language), image_data, mime_type)],
            max_completion_tokens=500,
        )
        return build_food_analysis_response(parse_json_payload(content))

    async def analyze_food_photo_detailed(
        self,
        image_data: bytes,
        mime_type: str = "image/jpeg",
        language: str = "uk",
    ) -> DishAnalysisResponse:
        logger.info(f"OpenAI detailed analysis, image_size={len(image_data)} bytes, language={language}")
        content = await self._complete(
            model=settings.OPENAI_VISION_MODEL,
            reasoning_effort=settings.OPENAI_VISION_REASONING_EFFORT,
            messages=[
                {"role": "system", "content": prompts.build_detailed_analysis_system_prompt(language)},
                self._image_message(
                    prompts.build_detailed_analysis_user_prompt(language),
                    image_data,
                    mime_type,
                ),
            ],
            max_completion_tokens=1500,
        )
        logger.info(f"OpenAI raw response: {content[:500]}")
        return build_dish_analysis_response(parse_json_payload(content))

    async def get_recommendations(
        self,
        daily_calories: int,
        daily_protein: float,
        daily_fat: float,
        daily_carbs: float,
        calorie_goal: int | None,
        recent_foods: list[str],
        language: str = "uk",
    ) -> RecommendationResponse:
        content = await self._complete(
            model=settings.OPENAI_CHAT_MODEL,
            reasoning_effort=settings.OPENAI_CHAT_REASONING_EFFORT,
            messages=[
                {
                    "role": "user",
                    "content": prompts.build_recommendations_prompt(
                        daily_calories=daily_calories,
                        daily_protein=daily_protein,
                        daily_fat=daily_fat,
                        daily_carbs=daily_carbs,
                        calorie_goal=calorie_goal,
                        recent_foods=recent_foods,
                        language=language,
                    ),
                }
            ],
            max_completion_tokens=800,
        )
        return build_recommendation_response(parse_json_payload(content))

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
    ) -> AICalorieRecommendationResponse:
        content = await self._complete(
            model=settings.OPENAI_CHAT_MODEL,
            reasoning_effort=settings.OPENAI_CHAT_REASONING_EFFORT,
            messages=[
                {
                    "role": "user",
                    "content": prompts.build_calorie_recommendation_prompt(
                        weight_kg=weight_kg,
                        height_cm=height_cm,
                        age_years=age_years,
                        gender=gender,
                        activity_level=activity_level,
                        goal=goal,
                        current_calorie_norm=current_calorie_norm,
                        language=language,
                    ),
                }
            ],
            max_completion_tokens=1000,
        )
        return build_calorie_recommendation_response(parse_json_payload(content))

    async def estimate_workout_calories(self, workout: WorkoutCaloriesInput) -> WorkoutCaloriesResponse:
        content = await self._complete(
            model=settings.OPENAI_CHAT_MODEL,
            reasoning_effort=settings.OPENAI_CHAT_REASONING_EFFORT,
            messages=[{"role": "user", "content": prompts.build_workout_calories_prompt(workout)}],
            max_completion_tokens=1000,
        )
        return build_workout_calories_response(parse_json_payload(content))


openai_service = OpenAIService()
