"""add_home_exercises

Revision ID: d8e9f0a1b2c3
Revises: c7d8e9f0a1b2
Create Date: 2026-12-24 12:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

from app.utils.exercise_catalog import builtin_exercise_rows

revision: str = "d8e9f0a1b2c3"
down_revision: Union[str, None] = "c7d8e9f0a1b2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    exercises_table = sa.table(
        "exercises",
        sa.column("id", sa.UUID()),
        sa.column("user_id", sa.UUID()),
        sa.column("name", sa.String()),
        sa.column("muscle_group", sa.String()),
    )
    op.execute(postgresql.insert(exercises_table).values(builtin_exercise_rows()).on_conflict_do_nothing())


def downgrade() -> None:
    # The rows stay: logged workouts may reference them, and re-running the upgrade skips existing ids.
    pass
