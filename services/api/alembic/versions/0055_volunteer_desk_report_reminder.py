"""The volunteer team desk, the report time and the evening-before reminder, for Figma H12 (8 December 2026).

Revision ID: 0055
Revises: 0054

- engagement.volunteer_opportunity.desk_phone: the team desk's number the coordinator gives with the
  opportunity. It is a team line, never a personal number, and a member sees it only once their offer
  is confirmed (H12 "call desk"; personal numbers stay private, FR-VOL-007).
- engagement.volunteer_offer.report_at: when the confirmed volunteer should arrive (H12 "Report
  time"), set by the coordinator with the role and meeting point; empty means the start time.
- engagement.volunteer_offer.reminded_at: when the evening-before reminder went out, so each
  confirmed volunteer is reminded once (H12 "Reminder set for the evening before").
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0055"
down_revision: str | None = "0054"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE engagement.volunteer_opportunity ADD COLUMN desk_phone text"
        " CHECK (desk_phone IS NULL OR desk_phone ~ '^\\+?[0-9]{9,15}$')"
    )
    op.execute("ALTER TABLE engagement.volunteer_offer ADD COLUMN report_at timestamptz")
    op.execute("ALTER TABLE engagement.volunteer_offer ADD COLUMN reminded_at timestamptz")
    # The reminder job looks only at confirmed offers that have not been reminded yet.
    op.execute(
        "CREATE INDEX volunteer_offer_unreminded ON engagement.volunteer_offer (opportunity_id)"
        " WHERE state = 'confirmed' AND reminded_at IS NULL"
    )


def downgrade() -> None:
    op.execute("DROP INDEX engagement.volunteer_offer_unreminded")
    op.execute("ALTER TABLE engagement.volunteer_offer DROP COLUMN reminded_at")
    op.execute("ALTER TABLE engagement.volunteer_offer DROP COLUMN report_at")
    op.execute("ALTER TABLE engagement.volunteer_opportunity DROP COLUMN desk_phone")
