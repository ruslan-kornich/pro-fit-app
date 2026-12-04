FALLBACK_MET = 5.0
DEFAULT_BODY_WEIGHT_KG = 70.0
MAX_REASONABLE_WORKOUT_CALORIES = 3000


def estimate_calories_by_met(active_seconds: int, body_weight_kg: float | None) -> int:
    body_weight = body_weight_kg or DEFAULT_BODY_WEIGHT_KG
    return round(FALLBACK_MET * body_weight * active_seconds / 3600)


def is_reasonable_calorie_estimate(calories: int) -> bool:
    return 0 <= calories <= MAX_REASONABLE_WORKOUT_CALORIES
