import asyncio
import os
from collections.abc import AsyncIterator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

import app.models  # noqa: F401
from app.config.db import Base, get_db
from app.config.settings import settings
from app.main import app
from app.repositories.exercise_repository import ExerciseRepository
from app.schemas.workouts import WorkoutCaloriesResponse

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL") or make_url(settings.ASYNC_DATABASE_URL).set(
    database="profit_test"
).render_as_string(hide_password=False)

TEST_PASSWORD = "StrongPass123!"


def _assert_test_database(url: str) -> None:
    database_name = make_url(url).database or ""
    if not database_name.endswith("_test"):
        raise RuntimeError(f"Refusing to reset non-test database '{database_name}'")


async def _recreate_schema() -> None:
    _assert_test_database(TEST_DATABASE_URL)
    engine = create_async_engine(TEST_DATABASE_URL, poolclass=NullPool)
    async with engine.begin() as connection:
        await connection.execute(text("DROP SCHEMA public CASCADE"))
        await connection.execute(text("CREATE SCHEMA public"))
        await connection.run_sync(Base.metadata.create_all)
    await engine.dispose()


async def seed_reference_data(session: AsyncSession) -> None:
    await ExerciseRepository(session).seed_builtins()


@pytest.fixture(scope="session", autouse=True)
def test_database_schema() -> None:
    asyncio.run(_recreate_schema())


@pytest.fixture
async def db_engine() -> AsyncIterator[AsyncEngine]:
    engine = create_async_engine(TEST_DATABASE_URL, poolclass=NullPool)
    table_names = ", ".join(f'"{table.name}"' for table in Base.metadata.sorted_tables)
    async with engine.begin() as connection:
        await connection.execute(text(f"TRUNCATE {table_names} RESTART IDENTITY CASCADE"))
    session_maker = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with session_maker() as session:
        await seed_reference_data(session)
    yield engine
    await engine.dispose()


@pytest.fixture
async def db_session(db_engine: AsyncEngine) -> AsyncIterator[AsyncSession]:
    session_maker = async_sessionmaker(db_engine, class_=AsyncSession, expire_on_commit=False)
    async with session_maker() as session:
        yield session


@pytest.fixture
async def client(db_engine: AsyncEngine) -> AsyncIterator[AsyncClient]:
    session_maker = async_sessionmaker(db_engine, class_=AsyncSession, expire_on_commit=False)

    async def override_get_db() -> AsyncIterator[AsyncSession]:
        async with session_maker() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as http_client:
        yield http_client
    app.dependency_overrides.clear()


async def register_user(client: AsyncClient, email: str) -> dict[str, str]:
    response = await client.post("/api/auth/register", json={"email": email, "password": TEST_PASSWORD})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture
async def user_headers(client: AsyncClient) -> dict[str, str]:
    return await register_user(client, "athlete@example.com")


@pytest.fixture
async def other_user_headers(client: AsyncClient) -> dict[str, str]:
    return await register_user(client, "stranger@example.com")


class FakeCalorieAI:
    def __init__(self) -> None:
        self.result: WorkoutCaloriesResponse | None = WorkoutCaloriesResponse(calories=321)
        self.error: Exception | None = None
        self.received_inputs: list = []

    async def estimate_workout_calories(self, workout_input):
        self.received_inputs.append(workout_input)
        if self.error is not None:
            raise self.error
        return self.result


@pytest.fixture(autouse=True)
def fake_calorie_ai(monkeypatch) -> FakeCalorieAI:
    fake = FakeCalorieAI()
    monkeypatch.setattr("app.services.workout_calorie_service.ai_service", fake)
    return fake
