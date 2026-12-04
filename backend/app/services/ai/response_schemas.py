"""Schemas handed to providers that support schema-constrained JSON output."""

from pydantic import BaseModel, Field


class QuickFoodAnalysisPayload(BaseModel):
    name: str = Field(description="Specific food name, including cooking method when visible")
    calories: int
    protein: float
    fat: float
    carbs: float
    grams: float = Field(description="Estimated total weight of the portion in grams")
    confidence: float = Field(description="Confidence of the identification, 0.0 to 1.0")


class DishItemPayload(BaseModel):
    name: str
    calories: int
    protein: float
    fat: float
    carbs: float
    grams: float


class DishAnalysisPayload(BaseModel):
    dish_name: str
    items: list[DishItemPayload]
    confidence: float


class RecommendationsPayload(BaseModel):
    recommendations: list[str]
    insights: str
    protein_status: str
    balance_score: int


class CalorieRecommendationPayload(BaseModel):
    recommended_calories_min: int
    recommended_calories_max: int
    recommended_calories_optimal: int
    explanation: str
    personalized_tips: list[str]
    factors_considered: list[str]


class WorkoutCaloriesPayload(BaseModel):
    calories: int


def _inline_references(node, definitions: dict) -> dict | list:
    """Replace every $ref with its definition; Gemini accepts no $ref/$defs."""
    if isinstance(node, list):
        return [_inline_references(item, definitions) for item in node]
    if not isinstance(node, dict):
        return node

    reference = node.get("$ref")
    if reference:
        definition_name = reference.rsplit("/", 1)[-1]
        return _inline_references(definitions[definition_name], definitions)

    return {key: _inline_references(value, definitions) for key, value in node.items() if key != "title"}


def json_schema_for(model: type[BaseModel]) -> dict:
    """Flat JSON schema for a payload model, ready to hand to a provider."""
    schema = model.model_json_schema()
    definitions = schema.pop("$defs", {})
    return _inline_references(schema, definitions)
