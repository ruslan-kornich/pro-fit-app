"""add_workout_pause_and_rest

Revision ID: e9f0a1b2c3d4
Revises: d8e9f0a1b2c3
Create Date: 2026-12-26 12:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "e9f0a1b2c3d4"
down_revision: Union[str, None] = "d8e9f0a1b2c3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("workouts", sa.Column("paused_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("workouts", sa.Column("paused_seconds", sa.Integer(), server_default="0", nullable=False))
    op.add_column("workout_exercises", sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("workout_sets", sa.Column("paused_seconds", sa.Integer(), server_default="0", nullable=False))
    op.add_column("workout_sets", sa.Column("rest_started_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("workout_sets", sa.Column("rest_finished_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("workout_sets", sa.Column("rest_paused_seconds", sa.Integer(), server_default="0", nullable=False))


def downgrade() -> None:
    op.drop_column("workout_sets", "rest_paused_seconds")
    op.drop_column("workout_sets", "rest_finished_at")
    op.drop_column("workout_sets", "rest_started_at")
    op.drop_column("workout_sets", "paused_seconds")
    op.drop_column("workout_exercises", "finished_at")
    op.drop_column("workouts", "paused_seconds")
    op.drop_column("workouts", "paused_at")
