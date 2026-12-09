"""The district a contribution supports, and an optional bank reference, for Figma H17 (9 December 2026).

Revision ID: 0058
Revises: 0057

- finance.contribution.district_code: the district the member's gift is for (the owner's choice for
  H17's District picker); defaults to the member's own district.
- finance.contribution.bank_reference may be empty: Figma H17 marks it optional (the owner chose to
  follow Figma exactly). A contribution without one carries the risk flag no_bank_reference, so the
  finance reviewer sees that it must be matched by amount, date and slip alone.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0058"
down_revision: str | None = "0057"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("ALTER TABLE finance.contribution ALTER COLUMN bank_reference DROP NOT NULL")
    op.execute("ALTER TABLE finance.contribution ADD COLUMN district_code text REFERENCES geo.district (district_code)")


def downgrade() -> None:
    op.execute("ALTER TABLE finance.contribution DROP COLUMN district_code")
    # A contribution sent without a reference keeps its own reference number in its place.
    op.execute("UPDATE finance.contribution SET bank_reference = contribution_ref WHERE bank_reference IS NULL")
    op.execute("ALTER TABLE finance.contribution ALTER COLUMN bank_reference SET NOT NULL")
