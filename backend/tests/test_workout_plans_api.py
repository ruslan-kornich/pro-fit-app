import pytest

from tests.workout_helpers import (
    BENCH_PRESS_ID,
    PUSH_UP_ID,
    add_exercise,
    add_manual_set,
    create_custom_exercise,
)

PLANS_URL = "/api/workout-plans"


async def create_plan(client, headers, name="Push day", exercise_ids=(PUSH_UP_ID, BENCH_PRESS_ID)) -> dict:
    response = await client.post(PLANS_URL, json={"name": name, "exercise_ids": list(exercise_ids)}, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


async def start_plan(client, headers, plan_id: str) -> dict:
    response = await client.post("/api/workouts/start", json={"plan_id": plan_id}, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


def exercise_ids_of(plan: dict) -> list[str]:
    return [exercise["id"] for exercise in plan["exercises"]]


async def test_create_and_list_keeps_exercise_order(client, user_headers):
    await create_plan(client, user_headers, "  First  ", [BENCH_PRESS_ID, PUSH_UP_ID])
    await create_plan(client, user_headers, "Second", [PUSH_UP_ID])

    plans = (await client.get(PLANS_URL, headers=user_headers)).json()

    assert [plan["name"] for plan in plans] == ["First", "Second"]
    assert exercise_ids_of(plans[0]) == [BENCH_PRESS_ID, PUSH_UP_ID]
    assert plans[0]["last_completed_at"] is None


async def test_update_replaces_name_and_exercises(client, user_headers):
    plan = await create_plan(client, user_headers)
    custom = await create_custom_exercise(client, user_headers, "Plank walk")

    response = await client.put(
        f"{PLANS_URL}/{plan['id']}",
        json={"name": "Renamed", "exercise_ids": [custom["id"], PUSH_UP_ID]},
        headers=user_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["name"] == "Renamed"
    assert exercise_ids_of(response.json()) == [custom["id"], PUSH_UP_ID]


@pytest.mark.parametrize(
    "payload",
    [
        {"name": "  ", "exercise_ids": [PUSH_UP_ID]},
        {"name": "Empty", "exercise_ids": []},
        {"name": "Repeated", "exercise_ids": [PUSH_UP_ID, PUSH_UP_ID]},
    ],
)
async def test_invalid_plan_is_rejected(client, user_headers, payload):
    response = await client.post(PLANS_URL, json=payload, headers=user_headers)
    assert response.status_code == 422


async def test_flexible_workout_leaves_plan_untouched(client, user_headers):
    plan = await create_plan(client, user_headers)
    workout = await start_plan(client, user_headers, plan["id"])
    assert workout["plan_name"] == "Push day"
    assert [block["exercise"]["id"] for block in workout["exercises"]] == [PUSH_UP_ID, BENCH_PRESS_ID]

    extra = await create_custom_exercise(client, user_headers, "Extra move")
    extra_block = await add_exercise(client, user_headers, workout["id"], extra["id"])
    await add_manual_set(client, user_headers, workout["exercises"][0]["id"], reps=10)
    await add_manual_set(client, user_headers, extra_block["id"], reps=12)
    finished = (await client.post(f"/api/workouts/{workout['id']}/finish", headers=user_headers)).json()

    assert [block["exercise"]["id"] for block in finished["exercises"]] == [PUSH_UP_ID, extra["id"]]
    saved_plan = (await client.get(f"{PLANS_URL}/{plan['id']}", headers=user_headers)).json()
    assert exercise_ids_of(saved_plan) == [PUSH_UP_ID, BENCH_PRESS_ID]
    assert saved_plan["last_completed_at"] == workout["started_at"]


async def test_unfinished_workout_does_not_complete_plan(client, user_headers):
    plan = await create_plan(client, user_headers)
    await start_plan(client, user_headers, plan["id"])
    saved_plan = (await client.get(f"{PLANS_URL}/{plan['id']}", headers=user_headers)).json()
    assert saved_plan["last_completed_at"] is None


async def test_deleting_plan_keeps_its_workouts(client, user_headers):
    plan = await create_plan(client, user_headers)
    workout = await start_plan(client, user_headers, plan["id"])

    assert (await client.delete(f"{PLANS_URL}/{plan['id']}", headers=user_headers)).status_code == 204

    kept = (await client.get(f"/api/workouts/{workout['id']}", headers=user_headers)).json()
    assert kept["plan_id"] is None
    assert kept["plan_name"] is None
    assert len(kept["exercises"]) == 2


async def test_start_rejects_plan_together_with_exercises(client, user_headers):
    plan = await create_plan(client, user_headers)
    response = await client.post(
        "/api/workouts/start",
        json={"plan_id": plan["id"], "exercise_ids": [PUSH_UP_ID]},
        headers=user_headers,
    )
    assert response.status_code == 422


async def test_foreign_plan_and_exercise_are_not_accessible(client, user_headers, other_user_headers):
    plan = await create_plan(client, user_headers)
    custom = await create_custom_exercise(client, user_headers, "Secret move")
    plan_url = f"{PLANS_URL}/{plan['id']}"
    payload = {"name": "Stolen", "exercise_ids": [PUSH_UP_ID]}

    responses = [
        await client.get(plan_url, headers=other_user_headers),
        await client.put(plan_url, json=payload, headers=other_user_headers),
        await client.delete(plan_url, headers=other_user_headers),
        await client.post("/api/workouts/start", json={"plan_id": plan["id"]}, headers=other_user_headers),
        await client.post(
            PLANS_URL, json={"name": "Foreign exercise", "exercise_ids": [custom["id"]]}, headers=other_user_headers
        ),
    ]

    assert [response.status_code for response in responses] == [404] * 5
    assert (await client.get(PLANS_URL, headers=other_user_headers)).json() == []
