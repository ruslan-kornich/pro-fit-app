"""Gemini provider built on the google-genai Interactions API.

Food photos are sent as inline base64 parts with a per-part media resolution,
which is the only place `ultra_high` is accepted by the API.
"""

import base64
import logging
from typing import Any

from google import genai

from app.config.settings import settings
from app.schemas.food import DishAnalysisResponse, FoodAnalysisResponse, RecommendationResponse
from app.schemas.profiles import AICalorieRecommendationResponse
from app.schemas.workouts import WorkoutCaloriesInput, WorkoutCaloriesResponse
from app.services.ai import prompts
from app.services.ai.base import AIParseError, AIProvider, AIProviderError
from app.services.ai.parsing import (
    build_calorie_recommendation_response,
    build_dish_analysis_response,
    build_food_analysis_response,
    build_recommendation_response,
    build_workout_calories_response,
    parse_json_payload,
)
from app.services.ai.response_schemas import (
    CalorieRecommendationPayload,
    DishAnalysisPayload,
    QuickFoodAnalysisPayload,
    RecommendationsPayload,
    WorkoutCaloriesPayload,
    json_schema_for,
)

logger = logging.getLogger(__name__)

SUPPORTED_MEDIA_RESOLUTIONS = {"low", "medium", "high", "ultra_high"}


class GeminiService(AIProvider):
    name = "gemini"

    def __init__(self):
        self._client: genai.Client | None = None

    def is_configured(self) -> bool:
        return bool(settings.GEMINI_API_KEY)

    @property
    def client(self) -> genai.Client:
        if self._client is None:
            if not self.is_configured():
                raise AIProviderError("GEMINI_API_KEY is not set")
            self._client = genai.Client(api_key=settings.GEMINI_API_KEY)
        return self._client

    def _media_resolution(self) -> str:
        resolution = settings.GEMINI_MEDIA_RESOLUTION.strip().lower()
        if resolution not in SUPPORTED_MEDIA_RESOLUTIONS:
            logger.warning(f"Unknown GEMINI_MEDIA_RESOLUTION '{resolution}', falling back to 'high'")
            return "high"
        return resolution

    def _image_part(self, image_data: bytes, mime_type: str) -> dict[str, str]:
        return {
            "type": "image",
            "data": base64.b64encode(image_data).decode("utf-8"),
            "mime_type": mime_type,
            "resolution": self._media_resolution(),
        }

    async def _create_interaction(
        self,
        model: str,
        input_parts: list[dict[str, Any]] | str,
        response_schema: type | None = None,
        system_instruction: str | None = None,
    ) -> str:
        """Call the model and return its raw text output."""
        request: dict[str, Any] = {"model": model, "input": input_parts}
        if system_instruction:
            request["system_instruction"] = system_instruction
        if response_schema is not None and settings.GEMINI_USE_STRUCTURED_OUTPUT:
            request["response_format"] = {
                "type": "text",
                "mime_type": "application/json",
                "schema": json_schema_for(response_schema),
            }

        try:
            interaction = await self.client.aio.interactions.create(**request)
        except Exception as error:
            if "response_format" in request:
                logger.warning(f"Gemini structured output failed ({error}), retrying without a schema")
                request.pop("response_format")
                try:
                    interaction = await self.client.aio.interactions.create(**request)
                except Exception as retry_error:
                    raise AIProviderError(f"Gemini API error: {retry_error}") from retry_error
            else:
                raise AIProviderError(f"Gemini API error: {error}") from error

        output_text = (getattr(interaction, "output_text", None) or "").strip()
        if not output_text:
            raise AIParseError("Gemini returned an empty response")
        return output_text

    async def analyze_food_photo(
        self,
        image_data: bytes,
        mime_type: str = "image/jpeg",
        language: str = "uk",
    ) -> FoodAnalysisResponse:
        output_text = await self._create_interaction(
            model=settings.GEMINI_VISION_MODEL,
            input_parts=[
                {"type": "text", "text": prompts.build_quick_analysis_prompt(language)},
                self._image_part(image_data, mime_type),
            ],
            response_schema=QuickFoodAnalysisPayload,
        )
        return build_food_analysis_response(parse_json_payload(output_text))

    async def analyze_food_photo_detailed(
        self,
        image_data: bytes,
        mime_type: str = "image/jpeg",
        language: str = "uk",
    ) -> DishAnalysisResponse:
        logger.info(
            f"Gemini detailed analysis, model={settings.GEMINI_VISION_MODEL}, "
            f"resolution={self._media_resolution()}, image_size={len(image_data)} bytes, language={language}"
        )
        output_text = await self._create_interaction(
            model=settings.GEMINI_VISION_MODEL,
            input_parts=[
                {"type": "text", "text": prompts.build_detailed_analysis_user_prompt(language)},
                self._image_part(image_data, mime_type),
            ],
            response_schema=DishAnalysisPayload,
            system_instruction=prompts.build_detailed_analysis_system_prompt(language),
        )
        logger.info(f"Gemini raw response: {output_text[:500]}")
        return build_dish_analysis_response(parse_json_payload(output_text))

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
        output_text = await self._create_interaction(
            model=settings.GEMINI_CHAT_MODEL,
            input_parts=prompts.build_recommendations_prompt(
                daily_calories=daily_calories,
                daily_protein=daily_protein,
                daily_fat=daily_fat,
                daily_carbs=daily_carbs,
                calorie_goal=calorie_goal,
                recent_foods=recent_foods,
                language=language,
            ),
            response_schema=RecommendationsPayload,
        )
        return build_recommendation_response(parse_json_payload(output_text))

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
        output_text = await self._create_interaction(
            model=settings.GEMINI_CHAT_MODEL,
            input_parts=prompts.build_calorie_recommendation_prompt(
                weight_kg=weight_kg,
                height_cm=height_cm,
                age_years=age_years,
                gender=gender,
                activity_level=activity_level,
                goal=goal,
                current_calorie_norm=current_calorie_norm,
                language=language,
            ),
            response_schema=CalorieRecommendationPayload,
        )
        return build_calorie_recommendation_response(parse_json_payload(output_text))

    async def estimate_workout_calories(self, workout: WorkoutCaloriesInput) -> WorkoutCaloriesResponse:
        output_text = await self._create_interaction(
            model=settings.GEMINI_CHAT_MODEL,
            input_parts=prompts.build_workout_calories_prompt(workout),
            response_schema=WorkoutCaloriesPayload,
        )
        return build_workout_calories_response(parse_json_payload(output_text))


gemini_service = GeminiService()
