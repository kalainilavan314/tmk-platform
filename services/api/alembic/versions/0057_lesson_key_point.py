"""A lesson's key point, for Figma H16's "Remember" box (9 December 2026).

Revision ID: 0057
Revises: 0056

community.course_lesson.remember_en / remember_ta: one short point the learner should keep, written
by the course's author in both languages. Optional: the box shows only on a lesson that has one.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0057"
down_revision: str | None = "0056"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE community.course_lesson"
        " ADD COLUMN remember_en text CHECK (remember_en IS NULL OR char_length(remember_en) BETWEEN 5 AND 300),"
        " ADD COLUMN remember_ta text CHECK (remember_ta IS NULL OR char_length(remember_ta) BETWEEN 5 AND 450),"
        " ADD CONSTRAINT lesson_remember_both CHECK ((remember_en IS NULL) = (remember_ta IS NULL))"
    )


def downgrade() -> None:
    op.execute(
        "ALTER TABLE community.course_lesson DROP CONSTRAINT lesson_remember_both,"
        " DROP COLUMN remember_ta, DROP COLUMN remember_en"
    )
