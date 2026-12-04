from uuid import UUID

from sqlalchemy import ForeignKey, Index, String, func
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.config.db import Base
from app.utils.model import CreatedUpdatedFieldsMixin, UUIDPrimaryKeyMixin


class ExerciseModel(Base, UUIDPrimaryKeyMixin, CreatedUpdatedFieldsMixin):
    __tablename__ = "exercises"

    user_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    muscle_group: Mapped[str | None] = mapped_column(String(20), nullable=True)


Index(
    "ix_exercises_user_lower_name",
    ExerciseModel.user_id,
    func.lower(ExerciseModel.name),
    unique=True,
)
