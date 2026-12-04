from app.utils.exercise_catalog import builtin_exercise_id
from tests.workout_helpers import (
    BENCH_PRESS_ID,
    PUSH_UP_ID,
    add_exercise,
    add_manual_set,
    start_workout,
)


async def test_start_and_get_active_workout(client, user_headers):
    workout = await start_workout(client, user_headers)

    response = await client.get("/api/workouts/active", headers=user_headers)

    assert response.status_code == 200
    assert response.json()["id"] == workout["id"]
    assert response.json()["status"] == "in_progress"
    assert response.json()["finished_at"] is None


async def test_no_active_workout_returns_null(client, user_headers):
    response = await client.get("/api/workouts/active", headers=user_headers)

    assert response.status_code == 200
    assert response.json() is None


async def test_second_start_returns_conflict_with_active_id(client, user_headers):
    workout = await start_workout(client, user_headers)

    response = await client.post("/api/workouts/start", headers=user_headers)

    assert response.status_code == 409
    assert response.json()["detail"] == {"code": "active_workout_exists", "workout_id": workout["id"]}


async def test_same_exercise_can_be_added_twice(client, user_headers):
    workout = await start_workout(client, user_headers)
    first_block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    second_block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)

    assert first_block["id"] != second_block["id"]
    assert (first_block["position"], second_block["position"]) == (0, 1)


async def test_unknown_exercise_returns_404(client, user_headers):
    workout = await start_workout(client, user_headers)

    response = await client.post(
        f"/api/workouts/{workout['id']}/exercises",
        json={"exercise_id": str(builtin_exercise_id("does_not_exist"))},
        headers=user_headers,
    )

    assert response.status_code == 404


async def test_timed_set_flow(client, user_headers):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)

    started = await client.post(f"/api/workouts/exercises-in-workout/{block['id']}/sets", json={}, headers=user_headers)
    assert started.status_code == 201
    running_set = started.json()["exercises"][0]["sets"][0]
    assert running_set["started_at"] is not None
    assert running_set["finished_at"] is None

    finished = await client.patch(f"/api/workouts/sets/{running_set['id']}", json={"reps": 20}, headers=user_headers)

    assert finished.status_code == 200
    finished_set = finished.json()["exercises"][0]["sets"][0]
    assert finished_set["reps"] == 20
    assert finished_set["finished_at"] is not None
    assert finished.json()["exercises"][0]["total_reps"] == 20


async def test_finishing_running_set_without_reps_is_rejected(client, user_headers):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    started = await client.post(f"/api/workouts/exercises-in-workout/{block['id']}/sets", json={}, headers=user_headers)
    running_set = started.json()["exercises"][0]["sets"][0]

    response = await client.patch(
        f"/api/workouts/sets/{running_set['id']}", json={"weight_kg": 10}, headers=user_headers
    )

    assert response.status_code == 422


async def test_starting_a_set_drops_running_set_without_reps(client, user_headers):
    workout = await start_workout(client, user_headers)
    push_ups = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    bench = await add_exercise(client, user_headers, workout["id"], BENCH_PRESS_ID)
    await client.post(f"/api/workouts/exercises-in-workout/{push_ups['id']}/sets", json={}, headers=user_headers)

    response = await client.post(
        f"/api/workouts/exercises-in-workout/{bench['id']}/sets", json={}, headers=user_headers
    )

    blocks = response.json()["exercises"]
    assert blocks[0]["sets"] == []
    assert len(blocks[1]["sets"]) == 1


async def test_edit_and_delete_set(client, user_headers):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], BENCH_PRESS_ID)
    created = await add_manual_set(client, user_headers, block["id"], reps=8, weight_kg=80)
    set_id = created["exercises"][0]["sets"][0]["id"]

    edited = await client.patch(
        f"/api/workouts/sets/{set_id}", json={"reps": 6, "weight_kg": None}, headers=user_headers
    )
    assert edited.json()["exercises"][0]["sets"][0]["reps"] == 6
    assert edited.json()["exercises"][0]["sets"][0]["weight_kg"] is None

    deleted = await client.delete(f"/api/workouts/sets/{set_id}", headers=user_headers)
    assert deleted.status_code == 200
    assert deleted.json()["exercises"][0]["sets"] == []


async def test_remove_exercise_block(client, user_headers):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)

    response = await client.delete(f"/api/workouts/{workout['id']}/exercises/{block['id']}", headers=user_headers)

    assert response.status_code == 200
    assert response.json()["exercises"] == []


async def test_finish_workout_estimates_calories_and_cleans_up(client, user_headers, fake_calorie_ai):
    workout = await start_workout(client, user_headers)
    push_ups = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    empty_block = await add_exercise(client, user_headers, workout["id"], BENCH_PRESS_ID)
    for _ in range(5):
        await add_manual_set(client, user_headers, push_ups["id"], reps=20)
    await client.post(f"/api/workouts/exercises-in-workout/{empty_block['id']}/sets", json={}, headers=user_headers)

    response = await client.post(f"/api/workouts/{workout['id']}/finish", headers=user_headers)

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "completed"
    assert body["finished_at"] is not None
    assert body["calories_burned"] == 321
    assert body["calories_source"] == "ai"
    assert (body["exercises_count"], body["sets_count"], body["total_reps"]) == (1, 5, 100)
    assert len(fake_calorie_ai.received_inputs) == 1
    assert (await client.get("/api/workouts/active", headers=user_headers)).json() is None


async def test_finish_without_sets_is_rejected(client, user_headers):
    workout = await start_workout(client, user_headers)

    response = await client.post(f"/api/workouts/{workout['id']}/finish", headers=user_headers)

    assert response.status_code == 422


async def test_finish_twice_is_conflict(client, user_headers):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    await add_manual_set(client, user_headers, block["id"], reps=10)
    await client.post(f"/api/workouts/{workout['id']}/finish", headers=user_headers)

    response = await client.post(f"/api/workouts/{workout['id']}/finish", headers=user_headers)

    assert response.status_code == 409


async def test_timed_set_not_allowed_in_completed_workout(client, user_headers):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    await add_manual_set(client, user_headers, block["id"], reps=10)
    await client.post(f"/api/workouts/{workout['id']}/finish", headers=user_headers)

    timed = await client.post(f"/api/workouts/exercises-in-workout/{block['id']}/sets", json={}, headers=user_headers)
    manual = await client.post(
        f"/api/workouts/exercises-in-workout/{block['id']}/sets", json={"reps": 12}, headers=user_headers
    )

    assert timed.status_code == 422
    assert manual.status_code == 201
