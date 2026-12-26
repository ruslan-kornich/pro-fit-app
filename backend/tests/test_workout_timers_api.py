from datetime import UTC, datetime, timedelta

import pytest

from tests.workout_helpers import BENCH_PRESS_ID, PUSH_UP_ID, add_exercise, add_manual_set, start_workout


class FakeClock:
    def __init__(self) -> None:
        self.now = datetime(2026, 12, 26, 12, 0, tzinfo=UTC)

    def __call__(self) -> datetime:
        return self.now

    def advance(self, seconds: int) -> None:
        self.now += timedelta(seconds=seconds)


@pytest.fixture
def clock(monkeypatch) -> FakeClock:
    fake_clock = FakeClock()
    monkeypatch.setattr("app.services.workout_service.utc_now", fake_clock)
    return fake_clock


async def post(client, headers, path: str, payload: dict | None = None, expected_status: int = 200) -> dict:
    response = await client.post(f"/api/workouts/{path}", json=payload or {}, headers=headers)
    assert response.status_code == expected_status, response.text
    return response.json()


async def start_set(client, headers, block_id: str) -> str:
    body = await post(client, headers, f"exercises-in-workout/{block_id}/sets", expected_status=201)
    return next(block for block in body["exercises"] if block["id"] == block_id)["sets"][-1]["id"]


async def test_finishing_a_set_starts_rest_and_next_set_ends_it(client, user_headers, clock):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    set_id = await start_set(client, user_headers, block["id"])

    clock.advance(40)
    resting = await post(client, user_headers, f"sets/{set_id}/finish")
    resting_set = resting["exercises"][0]["sets"][0]
    assert resting_set["duration_seconds"] == 40
    assert resting_set["reps"] is None
    assert resting_set["rest_started_at"] is not None
    assert resting_set["rest_seconds"] is None

    clock.advance(75)
    await client.patch(f"/api/workouts/sets/{set_id}", json={"reps": 12}, headers=user_headers)
    await start_set(client, user_headers, block["id"])

    sets = (await client.get(f"/api/workouts/{workout['id']}", headers=user_headers)).json()["exercises"][0]["sets"]
    assert (sets[0]["reps"], sets[0]["duration_seconds"], sets[0]["rest_seconds"]) == (12, 40, 75)
    assert sets[1]["finished_at"] is None


async def test_finishing_a_set_twice_keeps_the_first_result(client, user_headers, clock):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    set_id = await start_set(client, user_headers, block["id"])
    clock.advance(30)
    await post(client, user_headers, f"sets/{set_id}/finish", {"reps": 10})
    clock.advance(30)

    repeated = await post(client, user_headers, f"sets/{set_id}/finish", {"reps": 99})

    assert repeated["exercises"][0]["sets"][0]["duration_seconds"] == 30
    assert repeated["exercises"][0]["sets"][0]["reps"] == 10


async def test_pause_is_excluded_from_set_rest_and_workout(client, user_headers, clock):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    set_id = await start_set(client, user_headers, block["id"])

    clock.advance(20)
    paused = await post(client, user_headers, f"{workout['id']}/pause")
    assert paused["paused_at"] is not None
    clock.advance(100)
    await post(client, user_headers, f"{workout['id']}/pause")
    clock.advance(200)
    resumed = await post(client, user_headers, f"{workout['id']}/resume")
    assert (resumed["paused_at"], resumed["paused_seconds"]) == (None, 300)

    clock.advance(10)
    await post(client, user_headers, f"sets/{set_id}/finish", {"reps": 10})
    clock.advance(30)
    await post(client, user_headers, f"{workout['id']}/pause")
    clock.advance(600)
    second_set_id = await start_set(client, user_headers, block["id"])
    clock.advance(15)
    await post(client, user_headers, f"sets/{second_set_id}/finish", {"reps": 8})
    await post(client, user_headers, f"exercises-in-workout/{block['id']}/finish")

    finished = await post(client, user_headers, f"{workout['id']}/finish")

    sets = finished["exercises"][0]["sets"]
    assert [workout_set["duration_seconds"] for workout_set in sets] == [30, 15]
    assert [workout_set["rest_seconds"] for workout_set in sets] == [30, None]
    assert finished["paused_seconds"] == 900
    assert finished["duration_seconds"] == 75

    statistics = await client.get(
        "/api/statistics", params={"start_date": "2026-12-26", "end_date": "2026-12-26"}, headers=user_headers
    )
    assert statistics.json()["workouts"]["total_duration_seconds"] == 75


async def test_finishing_a_paused_workout_ends_the_pause(client, user_headers, clock, fake_calorie_ai):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    await add_manual_set(client, user_headers, block["id"], reps=10)
    clock.advance(60)
    await post(client, user_headers, f"{workout['id']}/pause")
    clock.advance(600)

    finished = await post(client, user_headers, f"{workout['id']}/finish")

    assert (finished["paused_at"], finished["duration_seconds"]) == (None, 60)
    assert fake_calorie_ai.received_inputs[0].duration_seconds == 60


async def test_finish_exercise_and_reopen_with_new_set(client, user_headers, clock):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    set_id = await start_set(client, user_headers, block["id"])
    await post(client, user_headers, f"exercises-in-workout/{block['id']}/finish", expected_status=409)
    await post(client, user_headers, f"sets/{set_id}/finish", {"reps": 10})

    finished = await post(client, user_headers, f"exercises-in-workout/{block['id']}/finish")
    assert finished["exercises"][0]["finished_at"] is not None
    assert finished["exercises"][0]["sets"][0]["rest_started_at"] is None

    await start_set(client, user_headers, block["id"])
    reopened = (await client.get(f"/api/workouts/{workout['id']}", headers=user_headers)).json()
    assert reopened["exercises"][0]["finished_at"] is None


async def test_rest_is_dropped_when_another_exercise_starts(client, user_headers, clock):
    workout = await start_workout(client, user_headers)
    push_ups = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    bench = await add_exercise(client, user_headers, workout["id"], BENCH_PRESS_ID)
    set_id = await start_set(client, user_headers, push_ups["id"])
    await post(client, user_headers, f"sets/{set_id}/finish", {"reps": 10})
    clock.advance(500)

    await start_set(client, user_headers, bench["id"])

    body = (await client.get(f"/api/workouts/{workout['id']}", headers=user_headers)).json()
    assert body["exercises"][0]["sets"][0]["rest_started_at"] is None


async def test_completed_workout_cannot_be_paused(client, user_headers):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    await add_manual_set(client, user_headers, block["id"], reps=10)
    await post(client, user_headers, f"{workout['id']}/finish")

    await post(client, user_headers, f"{workout['id']}/pause", expected_status=409)
    await post(client, user_headers, f"{workout['id']}/resume", expected_status=409)


async def test_shrinking_times_below_the_pause_drops_the_pause(client, user_headers, clock):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    await add_manual_set(client, user_headers, block["id"], reps=10)
    await post(client, user_headers, f"{workout['id']}/pause")
    clock.advance(3600)
    await post(client, user_headers, f"{workout['id']}/finish")

    updated = await client.patch(
        f"/api/workouts/{workout['id']}",
        json={"started_at": "2026-12-26T12:00:00Z", "finished_at": "2026-12-26T12:30:00Z"},
        headers=user_headers,
    )

    assert updated.json()["duration_seconds"] == 1800


async def test_other_user_cannot_control_timers(client, user_headers, other_user_headers):
    workout = await start_workout(client, user_headers)
    block = await add_exercise(client, user_headers, workout["id"], PUSH_UP_ID)
    set_id = await start_set(client, user_headers, block["id"])

    for path in (
        f"{workout['id']}/pause",
        f"{workout['id']}/resume",
        f"sets/{set_id}/finish",
        f"exercises-in-workout/{block['id']}/finish",
    ):
        await post(client, other_user_headers, path, expected_status=404)
