from httpx import AsyncClient

from app.utils.exercise_catalog import builtin_exercise_id

PUSH_UP_ID = str(builtin_exercise_id("push_up"))
BENCH_PRESS_ID = str(builtin_exercise_id("bench_press"))


async def create_custom_exercise(client: AsyncClient, headers: dict, name: str) -> dict:
    response = await client.post("/api/workouts/exercises", json={"name": name}, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


async def start_workout(client: AsyncClient, headers: dict) -> dict:
    response = await client.post("/api/workouts/start", headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


async def add_exercise(client: AsyncClient, headers: dict, workout_id: str, exercise_id: str) -> dict:
    response = await client.post(
        f"/api/workouts/{workout_id}/exercises",
        json={"exercise_id": exercise_id},
        headers=headers,
    )
    assert response.status_code == 201, response.text
    return response.json()["exercises"][-1]


async def add_manual_set(
    client: AsyncClient, headers: dict, workout_exercise_id: str, reps: int, weight_kg=None
) -> dict:
    response = await client.post(
        f"/api/workouts/exercises-in-workout/{workout_exercise_id}/sets",
        json={"reps": reps, "weight_kg": weight_kg},
        headers=headers,
    )
    assert response.status_code == 201, response.text
    return response.json()


async def finished_workout(client: AsyncClient, headers: dict, exercise_id: str = PUSH_UP_ID, reps: int = 20) -> dict:
    workout = await start_workout(client, headers)
    block = await add_exercise(client, headers, workout["id"], exercise_id)
    await add_manual_set(client, headers, block["id"], reps)
    response = await client.post(f"/api/workouts/{workout['id']}/finish", headers=headers)
    assert response.status_code == 200, response.text
    return response.json()
