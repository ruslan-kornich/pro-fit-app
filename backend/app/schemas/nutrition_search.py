from pydantic import BaseModel

from app.schemas.types import NutrientValue


class NutritionSearchResult(BaseModel):
    name: str
    calories: NutrientValue
    protein_g: NutrientValue
    fat_total_g: NutrientValue
    carbohydrates_total_g: NutrientValue
    serving_size_g: NutrientValue


class NutritionSearchResponse(BaseModel):
    query: str
    results: list[NutritionSearchResult]
