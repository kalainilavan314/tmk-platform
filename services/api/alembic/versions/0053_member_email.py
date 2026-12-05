"""The member's optional email address, given on A13 "Basic profile" (owner's Figma design, 5 December 2026).

Revision ID: 0053
Revises: 0052

- identity.member_email: one address per member, as typed and not confirmed, so nothing (sign-in,
  recovery, notices) relies on it yet. Kept in the identity schema beside the recovery number, apart
  from membership, household, assistance and finance data. It goes when the account is deleted.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0053"
down_revision: str | None = "0052"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE identity.member_email (
            member_id  uuid PRIMARY KEY REFERENCES npm.member (id) ON DELETE CASCADE,
            email      text NOT NULL CHECK (length(email) <= 254 AND email ~ '^[^@[:space:]]+@[^@[:space:]]+$'),
            added_at   timestamptz NOT NULL DEFAULT clock_timestamp()
        )
        """
    )


def downgrade() -> None:
    op.execute("DROP TABLE identity.member_email")
