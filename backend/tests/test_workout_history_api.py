from app.services.ai.base import AIProviderError
from tests.workout_helpers import (
    BENCH_PRESS_ID,
    PUSH_UP_ID,
    add_exercise,
    add_manual_set,
    finished_workout,
    start_workout,
)

PAST_WORKOUT = {
    "started_at": "2026-11-30T17:00:00Z",
    "finished_at": "2026-11-30T18:12:00Z",
    "note": "Chest day",
    "exercises": [
        {"exercise_id": BENCH_PRESS_ID, "sets": [{"reps": 8, "weight_kg": 80}, {"reps": 6, "weight_kg": 85}]},
        {"exercise_id": PUSH_UP_ID, "sets": [{"reps": 20}]},
    ],
}


async def create_past(client, headers, payload=None) -> dict:
    response = await client.post("/api/workouts", json=payload or PAST_WORKOUT, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


async def test_create_past_workout(client, user_headers):
    body = await create_past(client, user_headers)

    assert body["status"] == "completed"
    assert body["duration_seconds"] == 72 * 60
    assert (body["exercises_count"], body["sets_count"], body["total_reps"]) == (2, 3, 34)
    assert body["calories_burned"] == 321
    assert body["note"] == "Chest day"


async def test_past_workout_with_foreign_or_unknown_exercise_is_404(client, user_headers):
    payload = {
        **PAST_WORKOUT,
        "exercises": [{"exercise_id": "00000000-0000-0000-0000-000000000000", "sets": [{"reps": 5}]}],
    }

    response = await client.post("/api/workouts", json=payload, headers=user_headers)

    assert response.status_code == 404


async def test_list_is_newest_first_and_filters_by_date(client, user_headers):
    await create_past(client, user_headers)
    await create_past(
        client,
        user_headers,
        {**PAST_WORKOUT, "started_at": "2026-12-02T17:00:00Z", "finished_at": "2026-12-02T18:00:00Z"},
    )

    all_workouts = (await client.get("/api/workouts", headers=user_headers)).json()["workouts"]
    filtered = (
        await client.get(
            "/api/workouts", params={"start_date": "2026-12-01", "end_date": "2026-12-03"}, headers=user_headers
        )
    ).json()["workouts"]

    assert [workout["started_at"][:10] for workout in all_workouts] == ["2026-12-02", "2026-11-30"]
    assert len(filtered) == 1


async def test_get_update_and_delete_workout(client, user_headers):
    created = await create_past(client, user_headers)
    workout_url = f"/api/workouts/{created['id']}"

    assert (await client.get(workout_url, headers=user_headers)).status_code == 200

    updated = await client.patch(
        workout_url,
        json={"started_at": "2026-11-30T16:00:00Z", "note": "Moved"},
        headers=user_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["duration_seconds"] == 132 * 60
    assert updated.json()["note"] == "Moved"

    invalid = await client.patch(workout_url, json={"finished_at": "2026-11-30T15:00:00Z"}, headers=user_headers)
    assert invalid.status_code == 422

    deleted = await client.delete(workout_url, headers=user_headers)
    assert deleted.status_code == 204
    assert (await client.get(workout_url, headers=user_headers)).status_code == 404


async def test_active_workout_cannot_get_finished_at_via_patch(client, user_headers):
    workout = await start_workout(client, user_headers)

    response = await client.patch(
        f"/api/workouts/{workout['id']}", json={"finished_at": "2030-01-01T00:00:00Z"}, headers=user_headers
    )

    assert response.status_code == 422


async def test_edits_do_not_recalculate_until_asked(client, user_headers, fake_calorie_ai):
    created = await create_past(client, user_headers)
    fake_calorie_ai.error = AIProviderError("down")

    await client.patch(f"/api/workouts/{created['id']}", json={"note": "edited"}, headers=user_headers)
    unchanged = (await client.get(f"/api/workouts/{created['id']}", headers=user_headers)).json()
    recalculated = await client.post(f"/api/workouts/{created['id']}/recalculate-calories", headers=user_headers)

    assert unchanged["calories_burned"] == 321
    assert recalculated.status_code == 200
    assert recalculated.json()["calories_source"] == "estimate"


async def test_recalculate_active_workout_is_conflict(client, user_headers):
    workout = await start_workout(client, user_headers)

    response = await client.post(f"/api/workouts/{workout['id']}/recalculate-calories", headers=user_headers)

    assert response.status_code == 409


async def test_last_result_returns_most_recent_completed_sets(client, user_headers):
    await finished_workout(client, user_headers, exercise_id=PUSH_UP_ID, reps=15)
    await finished_workout(client, user_headers, exercise_id=PUSH_UP_ID, reps=18)
    active = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, active["id"], PUSH_UP_ID)
    await add_manual_set(client, user_headers, block["id"], reps=99)

    response = await client.get(f"/api/workouts/exercises/{PUSH_UP_ID}/last", headers=user_headers)

    assert response.status_code == 200
    assert [workout_set["reps"] for workout_set in response.json()["sets"]] == [18]


async def test_last_result_is_null_when_never_done(client, user_headers):
    response = await client.get(f"/api/workouts/exercises/{BENCH_PRESS_ID}/last", headers=user_headers)

    assert response.status_code == 200
    assert response.json() is None
