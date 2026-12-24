from app.utils.exercise_catalog import builtin_exercise_id
from tests.workout_helpers import PUSH_UP_ID, create_custom_exercise, finished_workout, start_workout


async def get_progress(client, headers) -> dict:
    response = await client.get("/api/workouts/progress", headers=headers)
    assert response.status_code == 200, response.text
    return response.json()


async def test_progress_is_empty_without_workouts(client, user_headers):
    progress = await get_progress(client, user_headers)

    assert progress["overall"] == {
        "level": 1,
        "experience": 0,
        "level_experience": 0,
        "next_level_experience": 100,
    }
    assert len(progress["muscle_groups"]) == 6
    assert all(achievement["tier"] == 0 for achievement in progress["achievements"])


async def test_finished_workout_adds_experience_to_its_muscle_group(client, user_headers):
    await finished_workout(client, user_headers, exercise_id=PUSH_UP_ID, reps=100)

    progress = await get_progress(client, user_headers)

    assert progress["overall"]["experience"] == 120
    assert progress["overall"]["level"] == 2
    experience_by_group = {item["muscle_group"]: item["experience"] for item in progress["muscle_groups"]}
    assert experience_by_group["chest"] == 100
    assert experience_by_group["legs"] == 0
    assert progress["week_workouts"] == 1


async def test_progress_ignores_active_and_foreign_workouts(client, user_headers, other_user_headers):
    await finished_workout(client, other_user_headers)
    await start_workout(client, user_headers)

    progress = await get_progress(client, user_headers)

    assert progress["overall"]["experience"] == 0


async def test_custom_exercise_named_like_builtin_does_not_count(client, user_headers):
    custom = await create_custom_exercise(client, user_headers, "push_up")
    await finished_workout(client, user_headers, exercise_id=custom["id"], reps=60)

    progress = await get_progress(client, user_headers)

    push_ups = next(item for item in progress["achievements"] if item["key"] == "push_ups")
    assert push_ups["value"] == 0


async def test_rewards_contain_only_what_the_workout_added(client, user_headers):
    first = await finished_workout(client, user_headers, reps=30)
    second = await finished_workout(client, user_headers, reps=70)

    first_rewards = (await client.get(f"/api/workouts/{first['id']}/rewards", headers=user_headers)).json()
    second_rewards = (await client.get(f"/api/workouts/{second['id']}/rewards", headers=user_headers)).json()

    assert first_rewards["experience"] == 50
    assert (first_rewards["previous_level"], first_rewards["level"]) == (1, 1)
    assert {item["key"] for item in first_rewards["unlocked_achievements"]} == {"workouts", "push_up_record"}
    assert second_rewards["experience"] == 90
    assert (second_rewards["previous_level"], second_rewards["level"]) == (1, 2)
    assert {item["key"]: item["target"] for item in second_rewards["unlocked_achievements"]} == {
        "push_ups": 50,
        "push_up_record": 50,
    }


async def test_rewards_are_private_and_need_a_completed_workout(client, user_headers, other_user_headers):
    finished = await finished_workout(client, user_headers)
    active = await start_workout(client, user_headers)

    foreign = await client.get(f"/api/workouts/{finished['id']}/rewards", headers=other_user_headers)
    unfinished = await client.get(f"/api/workouts/{active['id']}/rewards", headers=user_headers)

    assert foreign.status_code == 404
    assert unfinished.status_code == 409


async def test_start_with_exercises_keeps_their_order(client, user_headers):
    exercise_ids = [str(builtin_exercise_id(key)) for key in ("goblet_squat", "push_up", "crunches")]

    response = await client.post("/api/workouts/start", json={"exercise_ids": exercise_ids}, headers=user_headers)

    assert response.status_code == 201, response.text
    assert [block["exercise"]["id"] for block in response.json()["exercises"]] == exercise_ids


async def test_start_with_foreign_exercise_creates_nothing(client, user_headers, other_user_headers):
    foreign = await create_custom_exercise(client, other_user_headers, "Secret move")

    response = await client.post("/api/workouts/start", json={"exercise_ids": [foreign["id"]]}, headers=user_headers)
    active = await client.get("/api/workouts/active", headers=user_headers)

    assert response.status_code == 404
    assert active.json() is None
