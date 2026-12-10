from typing import Annotated

from pydantic import AfterValidator

NUTRIENT_DECIMAL_PLACES = 2


def round_nutrient_value(value: float) -> float:
    return round(value, NUTRIENT_DECIMAL_PLACES)


NutrientValue = Annotated[float, AfterValidator(round_nutrient_value)]
