"""Built-in exercises shared by all users. Names are i18n keys translated on the client.

Adding exercises later: append here and add a migration that inserts the new rows
with ON CONFLICT DO NOTHING (ids are deterministic, so re-inserting is harmless).
"""

import uuid

BUILTIN_EXERCISE_NAMESPACE = uuid.UUID("6f1c2a52-8a43-4c1e-9d0b-3f2f6b7c1a10")

BUILTIN_EXERCISES: list[tuple[str, str]] = [
    ("bench_press", "chest"),
    ("incline_bench_press", "chest"),
    ("dumbbell_bench_press", "chest"),
    ("incline_dumbbell_press", "chest"),
    ("dumbbell_fly", "chest"),
    ("push_up", "chest"),
    ("dips", "chest"),
    ("cable_crossover", "chest"),
    ("pull_up", "back"),
    ("chin_up", "back"),
    ("lat_pulldown", "back"),
    ("barbell_row", "back"),
    ("dumbbell_row", "back"),
    ("seated_cable_row", "back"),
    ("deadlift", "back"),
    ("hyperextension", "back"),
    ("squat", "legs"),
    ("front_squat", "legs"),
    ("leg_press", "legs"),
    ("lunges", "legs"),
    ("romanian_deadlift", "legs"),
    ("leg_extension", "legs"),
    ("leg_curl", "legs"),
    ("calf_raise", "legs"),
    ("bulgarian_split_squat", "legs"),
    ("overhead_press", "shoulders"),
    ("dumbbell_shoulder_press", "shoulders"),
    ("lateral_raise", "shoulders"),
    ("front_raise", "shoulders"),
    ("rear_delt_fly", "shoulders"),
    ("shrugs", "shoulders"),
    ("barbell_curl", "arms"),
    ("dumbbell_curl", "arms"),
    ("hammer_curl", "arms"),
    ("triceps_pushdown", "arms"),
    ("french_press", "arms"),
    ("close_grip_bench_press", "arms"),
    ("crunches", "core"),
    ("hanging_leg_raise", "core"),
    ("russian_twist", "core"),
    ("burpees", "full_body"),
    ("kettlebell_swing", "full_body"),
    ("dumbbell_floor_press", "chest"),
    ("bent_over_dumbbell_row", "back"),
    ("bodyweight_squat", "legs"),
    ("goblet_squat", "legs"),
    ("dumbbell_romanian_deadlift", "legs"),
    ("glute_bridge", "legs"),
    ("standing_dumbbell_press", "shoulders"),
    ("dumbbell_triceps_extension", "arms"),
    ("lying_leg_raise", "core"),
]


def builtin_exercise_id(name_key: str) -> uuid.UUID:
    return uuid.uuid5(BUILTIN_EXERCISE_NAMESPACE, name_key)


def builtin_exercise_rows() -> list[dict]:
    return [
        {"id": builtin_exercise_id(name_key), "user_id": None, "name": name_key, "muscle_group": muscle_group}
        for name_key, muscle_group in BUILTIN_EXERCISES
    ]
