"""Shared response parsing so every provider produces identical schemas."""

import json
import re

from app.schemas.food import DishAnalysisResponse, FoodAnalysisResponse, FoodItemAnalysis, RecommendationResponse
from app.schemas.profiles import AICalorieRecommendationResponse
from app.schemas.workouts import WorkoutCaloriesResponse
from app.services.ai.base import AIParseError


def extract_json_from_response(text: str) -> str:
    """Extract JSON object from response that may contain extra text."""
    match = re.search(r"\{[\s\S]*\}", text)
    if match:
        return match.group(0)
    return text


def parse_json_payload(text: str) -> dict:
    try:
        return json.loads(extract_json_from_response(text))
    except json.JSONDecodeError as error:
        raise AIParseError(f"Model returned non-JSON content: {text[:500]}") from error


def _optional_float(value) -> float | None:
    return float(value) if value is not None else None


def build_food_analysis_response(data: dict) -> FoodAnalysisResponse:
    return FoodAnalysisResponse(
        name=data.get("name", "Unknown food"),
        calories=int(data.get("calories", 200)),
        protein=_optional_float(data.get("protein")),
        fat=_optional_float(data.get("fat")),
        carbs=_optional_float(data.get("carbs")),
        grams=_optional_float(data.get("grams")),
        confidence=_optional_float(data.get("confidence")),
    )


def build_dish_analysis_response(data: dict) -> DishAnalysisResponse:
    items = []
    total_calories = 0
    total_grams = 0.0
    total_protein = 0.0
    total_fat = 0.0
    total_carbs = 0.0

    for item_data in data.get("items", []):
        item = FoodItemAnalysis(
            name=item_data.get("name", "Unknown"),
            calories=int(item_data.get("calories", 0)),
            protein=_optional_float(item_data.get("protein")),
            fat=_optional_float(item_data.get("fat")),
            carbs=_optional_float(item_data.get("carbs")),
            grams=_optional_float(item_data.get("grams")),
        )
        items.append(item)

        total_calories += item.calories
        total_grams += item.grams or 0
        total_protein += item.protein or 0
        total_fat += item.fat or 0
        total_carbs += item.carbs or 0

    return DishAnalysisResponse(
        dish_name=data.get("dish_name", "Mixed meal"),
        total_calories=total_calories,
        total_grams=total_grams,
        total_protein=total_protein,
        total_fat=total_fat,
        total_carbs=total_carbs,
        items=items,
        confidence=_optional_float(data.get("confidence")),
    )


def build_recommendation_response(data: dict) -> RecommendationResponse:
    return RecommendationResponse(
        recommendations=data.get("recommendations", []),
        insights=data.get("insights", ""),
        protein_status=data.get("protein_status", "adequate"),
        balance_score=int(data.get("balance_score", 50)),
    )


def build_calorie_recommendation_response(data: dict) -> AICalorieRecommendationResponse:
    return AICalorieRecommendationResponse(
        recommended_calories_min=int(data.get("recommended_calories_min", 1500)),
        recommended_calories_max=int(data.get("recommended_calories_max", 2500)),
        recommended_calories_optimal=int(data.get("recommended_calories_optimal", 2000)),
        explanation=data.get("explanation", "Based on your profile data."),
        personalized_tips=data.get("personalized_tips", []),
        factors_considered=data.get("factors_considered", []),
    )


def fallback_food_analysis() -> FoodAnalysisResponse:
    return FoodAnalysisResponse(
        name="Unknown food",
        calories=200,
        protein=10,
        fat=8,
        carbs=20,
        grams=150,
        confidence=0.3,
    )


def fallback_dish_analysis() -> DishAnalysisResponse:
    return DishAnalysisResponse(
        dish_name="Mixed meal (manual entry recommended)",
        total_calories=450,
        total_grams=350.0,
        total_protein=25.0,
        total_fat=15.0,
        total_carbs=45.0,
        items=[
            FoodItemAnalysis(name="Main component", calories=300, protein=20, fat=12, carbs=25, grams=200),
            FoodItemAnalysis(name="Side dish", calories=150, protein=5, fat=3, carbs=20, grams=150),
        ],
        confidence=0.2,
    )


def fallback_recommendations() -> RecommendationResponse:
    return RecommendationResponse(
        recommendations=[
            "Track your meals consistently for better insights",
            "Aim for a balanced distribution of macronutrients",
            "Stay hydrated throughout the day",
        ],
        insights="Keep logging your meals to get personalized recommendations.",
        protein_status="adequate",
        balance_score=50,
    )


def fallback_calorie_recommendation() -> AICalorieRecommendationResponse:
    return AICalorieRecommendationResponse(
        recommended_calories_min=1500,
        recommended_calories_max=2500,
        recommended_calories_optimal=2000,
        explanation="Unable to generate personalized recommendation. Please try again.",
        personalized_tips=[
            "Track your meals consistently",
            "Stay hydrated",
            "Eat a balanced diet",
        ],
        factors_considered=["Default recommendation"],
    )


def build_workout_calories_response(data: dict) -> WorkoutCaloriesResponse:
    try:
        return WorkoutCaloriesResponse(calories=round(float(data["calories"])))
    except (KeyError, TypeError, ValueError) as error:
        raise AIParseError(f"Workout calorie estimate missing or invalid: {data}") from error


def raise_unparsable_workout_calories() -> WorkoutCaloriesResponse:
    raise AIParseError("No provider returned a usable workout calorie estimate")
