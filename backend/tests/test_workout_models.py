from datetime import UTC, datetime

import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.models.exercises import ExerciseModel
from app.models.users import UserModel
from app.models.workouts import WorkoutModel, WorkoutStatus
from app.utils.exercise_catalog import BUILTIN_EXERCISES


async def create_user(db_session, email: str) -> UserModel:
    user = UserModel(email=email, hashed_password="not-a-real-hash")
    db_session.add(user)
    await db_session.commit()
    return user


async def test_builtin_catalog_is_seeded(db_session):
    builtin_count = await db_session.scalar(
        select(func.count()).select_from(ExerciseModel).where(ExerciseModel.user_id.is_(None))
    )

    assert builtin_count == len(BUILTIN_EXERCISES)


async def test_custom_exercise_name_is_unique_per_user_ignoring_case(db_session):
    user = await create_user(db_session, "models@example.com")
    db_session.add(ExerciseModel(user_id=user.id, name="Diamond push-ups"))
    await db_session.commit()

    db_session.add(ExerciseModel(user_id=user.id, name="diamond PUSH-ups"))
    with pytest.raises(IntegrityError):
        await db_session.commit()


async def test_same_custom_name_allowed_for_different_users(db_session):
    first_user = await create_user(db_session, "first@example.com")
    second_user = await create_user(db_session, "second@example.com")
    db_session.add_all(
        [
            ExerciseModel(user_id=first_user.id, name="Knuckle push-ups"),
            ExerciseModel(user_id=second_user.id, name="Knuckle push-ups"),
        ]
    )

    await db_session.commit()


async def test_only_one_in_progress_workout_per_user(db_session):
    user = await create_user(db_session, "active@example.com")
    now = datetime.now(UTC)
    db_session.add(WorkoutModel(user_id=user.id, status=WorkoutStatus.IN_PROGRESS, started_at=now))
    await db_session.commit()

    db_session.add(WorkoutModel(user_id=user.id, status=WorkoutStatus.IN_PROGRESS, started_at=now))
    with pytest.raises(IntegrityError):
        await db_session.commit()
