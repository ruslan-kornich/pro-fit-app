from tests.workout_helpers import PUSH_UP_ID, start_workout


async def test_statistics_include_completed_workouts_in_period(client, user_headers, other_user_headers):
    payload = {
        "started_at": "2026-11-30T17:00:00Z",
        "finished_at": "2026-11-30T18:00:00Z",
        "exercises": [{"exercise_id": PUSH_UP_ID, "sets": [{"reps": 20}]}],
    }
    await client.post("/api/workouts", json=payload, headers=user_headers)
    await client.post(
        "/api/workouts",
        json={**payload, "started_at": "2026-12-02T17:00:00Z", "finished_at": "2026-12-02T17:30:00Z"},
        headers=user_headers,
    )
    await client.post("/api/workouts", json=payload, headers=other_user_headers)
    await start_workout(client, user_headers)

    response = await client.get(
        "/api/statistics",
        params={"start_date": "2026-11-29", "end_date": "2026-12-03"},
        headers=user_headers,
    )

    assert response.status_code == 200
    assert response.json()["workouts"] == {
        "workouts_count": 2,
        "total_duration_seconds": 5400,
        "total_calories_burned": 642,
    }
