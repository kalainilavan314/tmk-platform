"""An idea's category, for Figma H13 Community ideas (9 December 2026).

Revision ID: 0056
Revises: 0055

community.idea.category: what the idea is about (education, livelihood, environment, health, roads,
water, other), picked by the member when suggesting it and shown on the card ("Education · 3 days
ago"). Ideas made before this, and from app versions that do not send one, are "other".
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0056"
down_revision: str | None = "0055"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE community.idea ADD COLUMN category text NOT NULL DEFAULT 'other'"
        " CHECK (category IN ('education', 'livelihood', 'environment', 'health', 'roads', 'water', 'other'))"
    )


def downgrade() -> None:
    op.execute("ALTER TABLE community.idea DROP COLUMN category")
