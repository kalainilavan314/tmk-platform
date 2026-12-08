"""Withdrawing a report and a volunteer's note, for the owner's Figma screens H09 and H10 (6 December 2026).

Revision ID: 0054
Revises: 0053

- community.issue gains the stage 'withdrawn' and community.case_action the kind 'withdrawn': the
  reporter may take back a report while it is still with the GN collector (H09 "Withdraw report").
  The case stays for the record; it simply closes.
- engagement.volunteer_profile.notes: the optional "Anything we should know?" note on H10, kept with
  the rest of the profile, so it goes when consent is withdrawn and the profile is deleted.
- engagement.volunteer_skill: Figma H10's eight skills in its order (Teaching, First aid, Driving,
  Cooking, IT help, Translation, Construction, Events). "Field work" is retired from the list; a
  member who already chose it keeps it until they take it off.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0054"
down_revision: str | None = "0053"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

OLD_STAGES = "('gn', 'returned', 'ds', 'district', 'regional', 'executive', 'implementation', 'resolved', 'declined', 'linked')"
NEW_STAGES = (
    "('gn', 'returned', 'ds', 'district', 'regional', 'executive', 'implementation', 'resolved', 'declined', 'linked',"
    " 'withdrawn')"
)
OLD_ACTIONS = (
    "('submitted', 'fact', 'finding', 'note', 'returned', 'reporter_replied', 'linked', 'forwarded', 'ds_report',"
    " 'district_action', 'escalated', 'regional_plan', 'executive_approved', 'executive_returned',"
    " 'executive_declined', 'assigned', 'progress', 'closed', 'challenged', 'challenge_rejected', 'reopened',"
    " 'public_summary', 'addition_moderated', 'breach_alerted')"
)
NEW_ACTIONS = OLD_ACTIONS[:-1] + ", 'withdrawn')"


def _stage_checks(stages: str, actions: str) -> None:
    op.execute("ALTER TABLE community.issue DROP CONSTRAINT issue_stage_check")
    op.execute(f"ALTER TABLE community.issue ADD CONSTRAINT issue_stage_check CHECK (stage IN {stages})")
    for column in ("from_stage", "to_stage"):
        op.execute(f"ALTER TABLE community.case_action DROP CONSTRAINT case_action_{column}_check")
        op.execute(
            f"ALTER TABLE community.case_action ADD CONSTRAINT case_action_{column}_check"
            f" CHECK ({column} IS NULL OR {column} IN {stages})"
        )
    op.execute("ALTER TABLE community.case_action DROP CONSTRAINT case_action_kind_check")
    op.execute(f"ALTER TABLE community.case_action ADD CONSTRAINT case_action_kind_check CHECK (kind IN {actions})")


def upgrade() -> None:
    _stage_checks(NEW_STAGES, NEW_ACTIONS)
    op.execute(
        "ALTER TABLE engagement.volunteer_profile"
        " ADD COLUMN notes text CHECK (notes IS NULL OR char_length(notes) BETWEEN 1 AND 500)"
    )
    op.execute(
        """
        INSERT INTO engagement.volunteer_skill (key, name_en, name_ta, position) VALUES
            ('first_aid', 'First aid', 'முதலுதவி', 2),
            ('driving', 'Driving', 'வாகனம் ஓட்டுதல்', 3),
            ('cooking', 'Cooking', 'சமையல்', 4),
            ('construction', 'Construction', 'கட்டுமானம்', 7)
        ON CONFLICT (key) DO NOTHING
        """
    )
    op.execute("UPDATE engagement.volunteer_skill SET position = 1 WHERE key = 'teaching'")
    op.execute("UPDATE engagement.volunteer_skill SET name_en = 'IT help', position = 5 WHERE key = 'it_support'")
    op.execute("UPDATE engagement.volunteer_skill SET position = 6 WHERE key = 'translation'")
    op.execute(
        "UPDATE engagement.volunteer_skill SET name_en = 'Events', name_ta = 'நிகழ்வுகள்', position = 8 WHERE key = 'event_logistics'"
    )
    op.execute("UPDATE engagement.volunteer_skill SET active = false, position = 9 WHERE key = 'field_work'")


def downgrade() -> None:
    op.execute("UPDATE engagement.volunteer_skill SET active = true, position = 4 WHERE key = 'field_work'")
    op.execute("UPDATE engagement.volunteer_skill SET name_en = 'IT support', position = 2 WHERE key = 'it_support'")
    op.execute("UPDATE engagement.volunteer_skill SET position = 3 WHERE key = 'translation'")
    op.execute(
        "UPDATE engagement.volunteer_skill SET name_en = 'Event logistics', name_ta = 'நிகழ்வு ஏற்பாடுகள்', position = 5"
        " WHERE key = 'event_logistics'"
    )
    # The added skills are retired rather than deleted: profiles may hold them.
    op.execute(
        "UPDATE engagement.volunteer_skill SET active = false WHERE key IN ('first_aid', 'driving', 'cooking', 'construction')"
    )
    op.execute("ALTER TABLE engagement.volunteer_profile DROP COLUMN notes")
    op.execute("DELETE FROM community.case_action WHERE kind = 'withdrawn' OR to_stage = 'withdrawn' OR from_stage = 'withdrawn'")
    op.execute("UPDATE community.issue SET stage = 'declined' WHERE stage = 'withdrawn'")
    _stage_checks(OLD_STAGES, OLD_ACTIONS)
