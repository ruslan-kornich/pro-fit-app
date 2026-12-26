from collections.abc import Sequence
from datetime import UTC, date, datetime
from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.workouts import WorkoutExerciseModel, WorkoutModel, WorkoutSetModel, WorkoutStatus
from app.repositories.exercise_repository import ExerciseRepository
from app.repositories.profile_repository import ProfileRepository
from app.repositories.workout_plan_repository import WorkoutPlanRepository
from app.repositories.workout_repository import WorkoutRepository
from app.schemas.workouts import (
    LastExerciseResultResponse,
    PastWorkoutCreate,
    WorkoutListResponse,
    WorkoutResponse,
    WorkoutSetCreate,
    WorkoutSetUpdate,
    WorkoutUpdate,
)
from app.services.workout_calorie_service import build_calories_input, estimate_workout_calories
from app.services.workout_mappers import build_set_response, build_workout_response, build_workout_summary
from app.utils.exceptions import ConflictException, NotFoundException, UnprocessableException


def utc_now() -> datetime:
    return datetime.now(UTC)


def active_workout_conflict(workout_id: UUID | None) -> ConflictException:
    return ConflictException({"code": "active_workout_exists", "workout_id": str(workout_id) if workout_id else None})


class WorkoutService:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.workout_repository = WorkoutRepository(session)
        self.exercise_repository = ExerciseRepository(session)
        self.plan_repository = WorkoutPlanRepository(session)
        self.profile_repository = ProfileRepository(session)

    async def _get_owned_workout(self, user_id: UUID, workout_id: UUID) -> WorkoutModel:
        workout = await self.workout_repository.get_owned(user_id, workout_id)
        if workout is None:
            raise NotFoundException("Workout not found")
        return workout

    async def _workout_response(self, user_id: UUID, workout_id: UUID) -> WorkoutResponse:
        return build_workout_response(await self._get_owned_workout(user_id, workout_id))

    async def _get_owned_block(self, user_id: UUID, workout_exercise_id: UUID) -> WorkoutExerciseModel:
        block = await self.workout_repository.get_owned_workout_exercise(user_id, workout_exercise_id)
        if block is None:
            raise NotFoundException("Workout exercise not found")
        return block

    async def _close_running_set(self, workout_id: UUID, now: datetime) -> None:
        running_set = await self.workout_repository.get_running_set(workout_id)
        if running_set is None:
            return
        if running_set.reps is None:
            await self.session.delete(running_set)
        else:
            running_set.finished_at = now
        await self.session.flush()

    @staticmethod
    def _ensure_in_progress(workout: WorkoutModel) -> None:
        if workout.status != WorkoutStatus.IN_PROGRESS:
            raise ConflictException("Workout is not in progress")

    @staticmethod
    def _end_pause(workout: WorkoutModel, now: datetime) -> None:
        """Add the pause to the workout and to whichever timer it froze."""
        if workout.paused_at is None:
            return
        pause_seconds = max(0, round((now - workout.paused_at).total_seconds()))
        workout.paused_at = None
        workout.paused_seconds += pause_seconds
        for block in workout.exercises:
            for workout_set in block.sets:
                if workout_set.is_running:
                    workout_set.paused_seconds += pause_seconds
                elif workout_set.is_resting:
                    workout_set.rest_paused_seconds += pause_seconds

    @staticmethod
    def _end_rest(workout: WorkoutModel, now: datetime, next_set_block_id: UUID | None = None) -> None:
        """Keep the rest only when another set of the same exercise follows it."""
        for block in workout.exercises:
            for workout_set in block.sets:
                if not workout_set.is_resting:
                    continue
                if block.id == next_set_block_id:
                    workout_set.rest_finished_at = now
                else:
                    workout_set.rest_started_at = None
                    workout_set.rest_paused_seconds = 0

    def _complete_set(self, workout: WorkoutModel, workout_set: WorkoutSetModel, now: datetime) -> None:
        self._end_pause(workout, now)
        workout_set.finished_at = now
        workout_set.rest_started_at = now

    async def _store_calorie_estimate(self, user_id: UUID, workout_id: UUID) -> None:
        workout = await self._get_owned_workout(user_id, workout_id)
        profile = await self.profile_repository.get_by_user_id(user_id)
        calories, source = await estimate_workout_calories(build_calories_input(workout, profile))
        workout.calories_burned = calories
        workout.calories_source = source
        await self.session.commit()

    async def _ensure_exercises_visible(self, user_id: UUID, exercise_ids: set[UUID]) -> None:
        visible_exercises = await self.exercise_repository.get_visible_many(user_id, exercise_ids)
        if len(visible_exercises) != len(exercise_ids):
            raise NotFoundException("Exercise not found")

    async def start_workout(
        self,
        user_id: UUID,
        exercise_ids: Sequence[UUID] = (),
        plan_id: UUID | None = None,
    ) -> WorkoutResponse:
        active = await self.workout_repository.get_active(user_id)
        if active is not None:
            raise active_workout_conflict(active.id)

        if plan_id is not None:
            plan = await self.plan_repository.get_owned(user_id, plan_id)
            if plan is None:
                raise NotFoundException("Workout plan not found")
            exercise_ids = [item.exercise_id for item in plan.exercises]
        elif exercise_ids:
            await self._ensure_exercises_visible(user_id, set(exercise_ids))

        workout = WorkoutModel(
            user_id=user_id,
            plan_id=plan_id,
            status=WorkoutStatus.IN_PROGRESS,
            started_at=utc_now(),
        )
        workout.exercises = [
            WorkoutExerciseModel(exercise_id=exercise_id, position=position)
            for position, exercise_id in enumerate(exercise_ids)
        ]
        self.session.add(workout)
        try:
            await self.session.commit()
        except IntegrityError as error:
            await self.session.rollback()
            active = await self.workout_repository.get_active(user_id)
            raise active_workout_conflict(active.id if active else None) from error
        return await self._workout_response(user_id, workout.id)

    async def get_active_workout(self, user_id: UUID) -> WorkoutResponse | None:
        active = await self.workout_repository.get_active(user_id)
        return build_workout_response(active) if active else None

    async def add_exercise(self, user_id: UUID, workout_id: UUID, exercise_id: UUID) -> WorkoutResponse:
        workout = await self._get_owned_workout(user_id, workout_id)
        exercise = await self.exercise_repository.get_visible(user_id, exercise_id)
        if exercise is None:
            raise NotFoundException("Exercise not found")

        next_position = max((block.position for block in workout.exercises), default=-1) + 1
        self.session.add(WorkoutExerciseModel(workout_id=workout.id, exercise_id=exercise.id, position=next_position))
        await self.session.commit()
        return await self._workout_response(user_id, workout_id)

    async def remove_exercise(self, user_id: UUID, workout_id: UUID, workout_exercise_id: UUID) -> WorkoutResponse:
        block = await self._get_owned_block(user_id, workout_exercise_id)
        if block.workout_id != workout_id:
            raise NotFoundException("Workout exercise not found")
        await self.session.delete(block)
        await self.session.commit()
        return await self._workout_response(user_id, workout_id)

    async def add_set(self, user_id: UUID, workout_exercise_id: UUID, data: WorkoutSetCreate) -> WorkoutResponse:
        block = await self._get_owned_block(user_id, workout_exercise_id)
        workout = await self._get_owned_workout(user_id, block.workout_id)

        if data.reps is None:
            if workout.status != WorkoutStatus.IN_PROGRESS:
                raise UnprocessableException("Timed sets are only possible in an active workout")
            now = utc_now()
            self._end_pause(workout, now)
            self._end_rest(workout, now, next_set_block_id=block.id)
            block.finished_at = None
            await self._close_running_set(workout.id, now)
            new_set = WorkoutSetModel(workout_exercise_id=block.id, started_at=now, weight_kg=data.weight_kg)
        else:
            new_set = WorkoutSetModel(workout_exercise_id=block.id, reps=data.reps, weight_kg=data.weight_kg)

        new_set.position = await self.workout_repository.next_set_position(block.id)
        self.session.add(new_set)
        await self.session.commit()
        return await self._workout_response(user_id, workout.id)

    async def update_set(self, user_id: UUID, set_id: UUID, data: WorkoutSetUpdate) -> WorkoutResponse:
        owned = await self.workout_repository.get_owned_set(user_id, set_id)
        if owned is None:
            raise NotFoundException("Set not found")
        workout_set, workout_id = owned

        changes = data.model_dump(exclude_unset=True)
        if "reps" in changes:
            if changes["reps"] is None:
                raise UnprocessableException("Reps cannot be cleared")
            workout_set.reps = changes["reps"]
        if "weight_kg" in changes:
            workout_set.weight_kg = changes["weight_kg"]

        if workout_set.is_running:
            if workout_set.reps is None:
                raise UnprocessableException("Reps are required to finish a set")
            self._complete_set(await self._get_owned_workout(user_id, workout_id), workout_set, utc_now())

        await self.session.commit()
        return await self._workout_response(user_id, workout_id)

    async def finish_set(self, user_id: UUID, set_id: UUID, data: WorkoutSetUpdate) -> WorkoutResponse:
        """Stop the set timer and start the rest timer; reps may be filled in while resting."""
        owned = await self.workout_repository.get_owned_set(user_id, set_id)
        if owned is None:
            raise NotFoundException("Set not found")
        workout_set, workout_id = owned

        if workout_set.is_running:
            workout = await self._get_owned_workout(user_id, workout_id)
            self._ensure_in_progress(workout)
            for field_name, value in data.model_dump(exclude_unset=True).items():
                setattr(workout_set, field_name, value)
            self._complete_set(workout, workout_set, utc_now())
            await self.session.commit()
        return await self._workout_response(user_id, workout_id)

    async def finish_exercise(self, user_id: UUID, workout_exercise_id: UUID) -> WorkoutResponse:
        block = await self._get_owned_block(user_id, workout_exercise_id)
        workout = await self._get_owned_workout(user_id, block.workout_id)
        self._ensure_in_progress(workout)
        if any(workout_set.is_running for workout_set in block.sets):
            raise ConflictException("Finish the running set first")

        now = utc_now()
        self._end_pause(workout, now)
        self._end_rest(workout, now)
        block.finished_at = now
        await self.session.commit()
        return await self._workout_response(user_id, workout.id)

    async def pause_workout(self, user_id: UUID, workout_id: UUID) -> WorkoutResponse:
        workout = await self._get_owned_workout(user_id, workout_id)
        self._ensure_in_progress(workout)
        if workout.paused_at is None:
            workout.paused_at = utc_now()
            await self.session.commit()
        return await self._workout_response(user_id, workout_id)

    async def resume_workout(self, user_id: UUID, workout_id: UUID) -> WorkoutResponse:
        workout = await self._get_owned_workout(user_id, workout_id)
        self._ensure_in_progress(workout)
        self._end_pause(workout, utc_now())
        await self.session.commit()
        return await self._workout_response(user_id, workout_id)

    async def delete_set(self, user_id: UUID, set_id: UUID) -> WorkoutResponse:
        owned = await self.workout_repository.get_owned_set(user_id, set_id)
        if owned is None:
            raise NotFoundException("Set not found")
        workout_set, workout_id = owned
        await self.session.delete(workout_set)
        await self.session.commit()
        return await self._workout_response(user_id, workout_id)

    async def finish_workout(self, user_id: UUID, workout_id: UUID) -> WorkoutResponse:
        workout = await self._get_owned_workout(user_id, workout_id)
        self._ensure_in_progress(workout)

        has_finished_sets = any(
            workout_set.reps is not None for block in workout.exercises for workout_set in block.sets
        )
        if not has_finished_sets:
            raise UnprocessableException("Workout has no finished sets")

        now = utc_now()
        self._end_pause(workout, now)
        self._end_rest(workout, now)
        for block in list(workout.exercises):
            kept_sets = [workout_set for workout_set in block.sets if workout_set.reps is not None]
            for workout_set in list(block.sets):
                if workout_set.reps is None:
                    await self.session.delete(workout_set)
                elif workout_set.is_running:
                    workout_set.finished_at = now
            if not kept_sets:
                await self.session.delete(block)

        workout.status = WorkoutStatus.COMPLETED
        workout.finished_at = now
        await self.session.commit()

        await self._store_calorie_estimate(user_id, workout_id)
        return await self._workout_response(user_id, workout_id)

    async def list_workouts(
        self,
        user_id: UUID,
        start_date: date | None,
        end_date: date | None,
    ) -> WorkoutListResponse:
        workouts = await self.workout_repository.list_for_user(user_id, start_date, end_date)
        return WorkoutListResponse(workouts=[build_workout_summary(workout) for workout in workouts])

    async def get_workout(self, user_id: UUID, workout_id: UUID) -> WorkoutResponse:
        return await self._workout_response(user_id, workout_id)

    async def update_workout(self, user_id: UUID, workout_id: UUID, data: WorkoutUpdate) -> WorkoutResponse:
        workout = await self._get_owned_workout(user_id, workout_id)
        changes = data.model_dump(exclude_unset=True)
        is_active = workout.status == WorkoutStatus.IN_PROGRESS

        if is_active and "finished_at" in changes:
            raise UnprocessableException("Finish the workout instead of setting finished_at")

        started_at = changes.get("started_at") or workout.started_at
        if is_active and started_at > utc_now():
            raise UnprocessableException("An active workout cannot start in the future")
        if not is_active:
            finished_at = changes.get("finished_at") or workout.finished_at
            if finished_at is None or finished_at <= started_at:
                raise UnprocessableException("finished_at must be after started_at")
            workout.finished_at = finished_at
            if workout.paused_seconds >= (finished_at - started_at).total_seconds():
                workout.paused_seconds = 0

        workout.started_at = started_at
        if "note" in changes:
            workout.note = changes["note"]

        await self.session.commit()
        return await self._workout_response(user_id, workout_id)

    async def delete_workout(self, user_id: UUID, workout_id: UUID) -> None:
        workout = await self._get_owned_workout(user_id, workout_id)
        await self.session.delete(workout)
        await self.session.commit()

    async def recalculate_calories(self, user_id: UUID, workout_id: UUID) -> WorkoutResponse:
        workout = await self._get_owned_workout(user_id, workout_id)
        if workout.status != WorkoutStatus.COMPLETED:
            raise ConflictException("Only completed workouts can be recalculated")
        await self._store_calorie_estimate(user_id, workout_id)
        return await self._workout_response(user_id, workout_id)

    async def create_past_workout(self, user_id: UUID, data: PastWorkoutCreate) -> WorkoutResponse:
        await self._ensure_exercises_visible(user_id, {item.exercise_id for item in data.exercises})

        workout = WorkoutModel(
            user_id=user_id,
            status=WorkoutStatus.COMPLETED,
            started_at=data.started_at,
            finished_at=data.finished_at,
            note=data.note,
        )
        for block_position, item in enumerate(data.exercises):
            block = WorkoutExerciseModel(exercise_id=item.exercise_id, position=block_position)
            block.sets = [
                WorkoutSetModel(position=set_position, reps=set_input.reps, weight_kg=set_input.weight_kg)
                for set_position, set_input in enumerate(item.sets)
            ]
            workout.exercises.append(block)

        self.session.add(workout)
        await self.session.commit()
        await self._store_calorie_estimate(user_id, workout.id)
        return await self._workout_response(user_id, workout.id)

    async def get_last_exercise_result(self, user_id: UUID, exercise_id: UUID) -> LastExerciseResultResponse | None:
        if await self.exercise_repository.get_visible(user_id, exercise_id) is None:
            raise NotFoundException("Exercise not found")
        last_block = await self.workout_repository.get_last_completed_block(user_id, exercise_id)
        if last_block is None:
            return None
        block, workout_started_at = last_block
        return LastExerciseResultResponse(
            workout_id=block.workout_id,
            workout_started_at=workout_started_at,
            sets=[build_set_response(workout_set) for workout_set in block.sets if workout_set.reps is not None],
        )
