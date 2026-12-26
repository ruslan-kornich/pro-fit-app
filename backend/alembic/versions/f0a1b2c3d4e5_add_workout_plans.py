"""add_workout_plans

Revision ID: f0a1b2c3d4e5
Revises: e9f0a1b2c3d4
Create Date: 2026-12-26 18:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "f0a1b2c3d4e5"
down_revision: Union[str, None] = "e9f0a1b2c3d4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def timestamp_columns() -> list[sa.Column]:
    return [
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    ]


def upgrade() -> None:
    op.create_table(
        "workout_plans",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        *timestamp_columns(),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_workout_plans_user_id", "workout_plans", ["user_id"], unique=False)

    op.create_table(
        "workout_plan_exercises",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("plan_id", sa.UUID(), nullable=False),
        sa.Column("exercise_id", sa.UUID(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        *timestamp_columns(),
        sa.ForeignKeyConstraint(["plan_id"], ["workout_plans.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["exercise_id"], ["exercises.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_workout_plan_exercises_plan_id", "workout_plan_exercises", ["plan_id"], unique=False)
    op.create_index("ix_workout_plan_exercises_exercise_id", "workout_plan_exercises", ["exercise_id"], unique=False)

    op.add_column("workouts", sa.Column("plan_id", sa.UUID(), nullable=True))
    op.create_foreign_key(
        "workouts_plan_id_fkey", "workouts", "workout_plans", ["plan_id"], ["id"], ondelete="SET NULL"
    )
    op.create_index("ix_workouts_plan_id", "workouts", ["plan_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_workouts_plan_id", table_name="workouts")
    op.drop_constraint("workouts_plan_id_fkey", "workouts", type_="foreignkey")
    op.drop_column("workouts", "plan_id")
    op.drop_table("workout_plan_exercises")
    op.drop_table("workout_plans")
