from app.utils.exercise_catalog import BUILTIN_EXERCISES
from tests.workout_helpers import PUSH_UP_ID, create_custom_exercise, finished_workout


async def test_list_contains_builtins_and_own_custom_exercises(client, user_headers):
    custom = await create_custom_exercise(client, user_headers, "Diamond push-ups")

    response = await client.get("/api/workouts/exercises", headers=user_headers)

    assert response.status_code == 200
    exercises = response.json()
    assert len(exercises) == len(BUILTIN_EXERCISES) + 1
    custom_items = [item for item in exercises if item["is_custom"]]
    assert [item["id"] for item in custom_items] == [custom["id"]]


async def test_duplicate_custom_name_is_rejected_case_insensitively(client, user_headers):
    await create_custom_exercise(client, user_headers, "Diamond push-ups")

    response = await client.post("/api/workouts/exercises", json={"name": "  diamond PUSH-UPS "}, headers=user_headers)

    assert response.status_code == 409


async def test_blank_name_is_rejected(client, user_headers):
    response = await client.post("/api/workouts/exercises", json={"name": "   "}, headers=user_headers)

    assert response.status_code == 422


async def test_rename_custom_exercise(client, user_headers):
    custom = await create_custom_exercise(client, user_headers, "Pushups")

    response = await client.patch(
        f"/api/workouts/exercises/{custom['id']}",
        json={"name": "Push-ups on knuckles", "muscle_group": "chest"},
        headers=user_headers,
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Push-ups on knuckles"
    assert response.json()["muscle_group"] == "chest"


async def test_builtin_exercise_cannot_be_modified_or_deleted(client, user_headers):
    patch_response = await client.patch(
        f"/api/workouts/exercises/{PUSH_UP_ID}", json={"name": "Hacked"}, headers=user_headers
    )
    delete_response = await client.delete(f"/api/workouts/exercises/{PUSH_UP_ID}", headers=user_headers)

    assert patch_response.status_code == 404
    assert delete_response.status_code == 404


async def test_unused_custom_exercise_can_be_deleted(client, user_headers):
    custom = await create_custom_exercise(client, user_headers, "Temporary")

    response = await client.delete(f"/api/workouts/exercises/{custom['id']}", headers=user_headers)

    assert response.status_code == 204


async def test_used_custom_exercise_cannot_be_deleted(client, user_headers):
    custom = await create_custom_exercise(client, user_headers, "Archer push-ups")
    await finished_workout(client, user_headers, exercise_id=custom["id"])

    response = await client.delete(f"/api/workouts/exercises/{custom['id']}", headers=user_headers)

    assert response.status_code == 409


async def test_last_used_at_is_set_after_a_workout(client, user_headers):
    await finished_workout(client, user_headers, exercise_id=PUSH_UP_ID)

    response = await client.get("/api/workouts/exercises", headers=user_headers)

    push_up = next(item for item in response.json() if item["id"] == PUSH_UP_ID)
    assert push_up["last_used_at"] is not None
