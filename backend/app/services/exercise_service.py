from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.exercise_repository import ExerciseRepository
from app.schemas.workouts import ExerciseCreate, ExerciseResponse, ExerciseUpdate
from app.services.workout_mappers import build_exercise_response
from app.utils.exceptions import ConflictException, NotFoundException

DUPLICATE_NAME_MESSAGE = "Exercise with this name already exists"


class ExerciseService:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.exercise_repository = ExerciseRepository(session)

    async def list_exercises(self, user_id: UUID) -> list[ExerciseResponse]:
        rows = await self.exercise_repository.list_visible_with_last_use(user_id)
        return [build_exercise_response(exercise, last_used_at) for exercise, last_used_at in rows]

    async def create_exercise(self, user_id: UUID, data: ExerciseCreate) -> ExerciseResponse:
        if await self.exercise_repository.find_owned_by_name(user_id, data.name):
            raise ConflictException(DUPLICATE_NAME_MESSAGE)
        exercise = await self.exercise_repository.create(
            user_id=user_id,
            name=data.name,
            muscle_group=data.muscle_group,
        )
        return build_exercise_response(exercise)

    async def update_exercise(self, user_id: UUID, exercise_id: UUID, data: ExerciseUpdate) -> ExerciseResponse:
        exercise = await self.exercise_repository.get_owned(user_id, exercise_id)
        if exercise is None:
            raise NotFoundException("Exercise not found")

        changes = data.model_dump(exclude_unset=True)
        new_name = changes.get("name")
        if new_name:
            if await self.exercise_repository.find_owned_by_name(user_id, new_name, exclude_id=exercise.id):
                raise ConflictException(DUPLICATE_NAME_MESSAGE)
            exercise.name = new_name
        if "muscle_group" in changes:
            exercise.muscle_group = changes["muscle_group"]

        await self.session.commit()
        return build_exercise_response(exercise)

    async def delete_exercise(self, user_id: UUID, exercise_id: UUID) -> None:
        exercise = await self.exercise_repository.get_owned(user_id, exercise_id)
        if exercise is None:
            raise NotFoundException("Exercise not found")
        if await self.exercise_repository.is_used(exercise.id):
            raise ConflictException("Exercise is used in workouts")
        await self.exercise_repository.delete(exercise.id)
