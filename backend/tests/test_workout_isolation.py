import pytest

from tests.workout_helpers import (
    PUSH_UP_ID,
    add_exercise,
    add_manual_set,
    create_custom_exercise,
    start_workout,
)


@pytest.fixture
async def owner_data(client, user_headers) -> dict:
    custom = await create_custom_exercise(client, user_headers, "Secret move")
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], custom["id"])
    with_set = await add_manual_set(client, user_headers, block["id"], reps=10)
    return {
        "exercise_id": custom["id"],
        "workout_id": workout["id"],
        "block_id": block["id"],
        "set_id": with_set["exercises"][0]["sets"][0]["id"],
    }


def foreign_requests(data: dict) -> list[tuple[str, str, dict | None]]:
    workout_url = f"/api/workouts/{data['workout_id']}"
    return [
        ("PATCH", f"/api/workouts/exercises/{data['exercise_id']}", {"name": "Stolen"}),
        ("DELETE", f"/api/workouts/exercises/{data['exercise_id']}", None),
        ("GET", f"/api/workouts/exercises/{data['exercise_id']}/last", None),
        ("POST", f"/api/workouts/exercises-in-workout/{data['block_id']}/sets", {"reps": 5}),
        ("PATCH", f"/api/workouts/sets/{data['set_id']}", {"reps": 1}),
        ("DELETE", f"/api/workouts/sets/{data['set_id']}", None),
        ("GET", workout_url, None),
        ("PATCH", workout_url, {"note": "hacked"}),
        ("POST", f"{workout_url}/finish", None),
        ("POST", f"{workout_url}/recalculate-calories", None),
        ("POST", f"{workout_url}/exercises", {"exercise_id": PUSH_UP_ID}),
        ("DELETE", f"{workout_url}/exercises/{data['block_id']}", None),
        ("DELETE", workout_url, None),
    ]


async def test_other_user_gets_404_everywhere(client, owner_data, other_user_headers, user_headers):
    for method, url, payload in foreign_requests(owner_data):
        response = await client.request(method, url, json=payload, headers=other_user_headers)
        assert response.status_code == 404, f"{method} {url} -> {response.status_code}"

    owner_view = await client.get(f"/api/workouts/{owner_data['workout_id']}", headers=user_headers)
    assert owner_view.json()["note"] is None
    assert owner_view.json()["exercises"][0]["sets"][0]["reps"] == 10


async def test_other_user_cannot_use_foreign_exercise_in_own_workout(client, owner_data, other_user_headers):
    workout = await start_workout(client, other_user_headers)

    response = await client.post(
        f"/api/workouts/{workout['id']}/exercises",
        json={"exercise_id": owner_data["exercise_id"]},
        headers=other_user_headers,
    )

    assert response.status_code == 404


async def test_lists_never_show_foreign_data(client, owner_data, other_user_headers):
    exercises = (await client.get("/api/workouts/exercises", headers=other_user_headers)).json()
    workouts = (await client.get("/api/workouts", headers=other_user_headers)).json()["workouts"]
    active = (await client.get("/api/workouts/active", headers=other_user_headers)).json()

    assert all(item["id"] != owner_data["exercise_id"] for item in exercises)
    assert not any(item["is_custom"] for item in exercises)
    assert workouts == []
    assert active is None


async def test_other_user_can_create_same_custom_name_and_start_own_workout(client, owner_data, other_user_headers):
    own_exercise = await create_custom_exercise(client, other_user_headers, "Secret move")
    own_workout = await start_workout(client, other_user_headers)

    assert own_exercise["id"] != owner_data["exercise_id"]
    assert own_workout["id"] != owner_data["workout_id"]


async def test_requests_without_token_are_rejected(client):
    response = await client.get("/api/workouts")

    assert response.status_code in (401, 403)
