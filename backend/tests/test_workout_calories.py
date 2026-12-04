import pytest

from app.models.workouts import CaloriesSource
from app.schemas.workouts import (
    WorkoutCaloriesExerciseInput,
    WorkoutCaloriesInput,
    WorkoutCaloriesResponse,
    WorkoutCaloriesSetInput,
)
from app.services.ai.base import AIParseError, AIProviderError
from app.services.ai.parsing import build_workout_calories_response
from app.services.ai.prompts import build_workout_calories_prompt
from app.services.ai_service import AIService
from app.services.workout_calorie_service import estimate_workout_calories
from app.utils.workout_calories import estimate_calories_by_met

SAMPLE_INPUT = WorkoutCaloriesInput(
    duration_seconds=3600,
    exercises=[
        WorkoutCaloriesExerciseInput(
            name="push up",
            sets=[WorkoutCaloriesSetInput(reps=20, duration_seconds=40)],
        ),
        WorkoutCaloriesExerciseInput(
            name="bench press",
            sets=[WorkoutCaloriesSetInput(reps=8, weight_kg=80, duration_seconds=30)],
        ),
    ],
    weight_kg=80,
    height_cm=180,
    age_years=30,
    gender="male",
)


def test_met_fallback_uses_body_weight_and_duration():
    assert estimate_calories_by_met(active_seconds=3600, body_weight_kg=80) == 400
    assert estimate_calories_by_met(active_seconds=1800, body_weight_kg=None) == 175


def test_prompt_lists_exercises_sets_and_person():
    prompt = build_workout_calories_prompt(SAMPLE_INPUT)

    assert "push up: 20 reps (40s)" in prompt
    assert "bench press: 8 reps x 80 kg (30s)" in prompt
    assert "60 minutes" in prompt
    assert "80" in prompt


def test_parsing_accepts_numbers_and_rejects_garbage():
    assert build_workout_calories_response({"calories": "312.6"}).calories == 313
    with pytest.raises(AIParseError):
        build_workout_calories_response({"kcal": 300})


async def test_ai_estimate_is_used_when_reasonable(fake_calorie_ai):
    fake_calorie_ai.result = WorkoutCaloriesResponse(calories=350)

    calories, source = await estimate_workout_calories(SAMPLE_INPUT)

    assert (calories, source) == (350, CaloriesSource.AI)
    assert fake_calorie_ai.received_inputs == [SAMPLE_INPUT]


async def test_out_of_range_estimate_falls_back_to_met(fake_calorie_ai):
    fake_calorie_ai.result = WorkoutCaloriesResponse(calories=9000)

    assert await estimate_workout_calories(SAMPLE_INPUT) == (400, CaloriesSource.ESTIMATE)


async def test_provider_failure_falls_back_to_met(fake_calorie_ai):
    fake_calorie_ai.error = AIProviderError("quota exceeded")

    assert await estimate_workout_calories(SAMPLE_INPUT) == (400, CaloriesSource.ESTIMATE)


class StubProvider:
    def __init__(self, name: str, result=None, error: Exception | None = None):
        self.name = name
        self.result = result
        self.error = error
        self.calls = 0

    def is_configured(self) -> bool:
        return True

    async def estimate_workout_calories(self, _workout):
        self.calls += 1
        if self.error:
            raise self.error
        return self.result


async def test_ai_service_falls_back_to_second_provider(monkeypatch):
    failing = StubProvider("gemini", error=AIProviderError("down"))
    working = StubProvider("openai", result=WorkoutCaloriesResponse(calories=280))
    service = AIService()
    monkeypatch.setattr(service, "provider_chain", lambda _provider_name=None: [failing, working])

    result = await service.estimate_workout_calories(SAMPLE_INPUT)

    assert result.calories == 280
    assert (failing.calls, working.calls) == (1, 1)


async def test_ai_service_raises_when_all_providers_return_garbage(monkeypatch):
    broken = StubProvider("openai", error=AIParseError("not json"))
    service = AIService()
    monkeypatch.setattr(service, "provider_chain", lambda _provider_name=None: [broken])

    with pytest.raises(AIParseError):
        await service.estimate_workout_calories(SAMPLE_INPUT)
