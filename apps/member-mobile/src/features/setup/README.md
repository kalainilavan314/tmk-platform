# Resume setup and optional questions

The screens are `app/(member)/setup/index.tsx` (A18) and `app/(member)/setup/survey.tsx` (A15), rebuilt to the owner's Figma design on 6 December 2026.

- `setupSteps.ts` turns the API's registration progress into A18's five steps: account, identity document (consent and its photos), selfie, review and submit (or the reviewer's update request), and profile and area, which opens after identity approval. The API stays the source of truth, so a stale phone cannot skip a step or bypass consent.
- `ChoiceCard.tsx` is A15's radio card.

A15 asks about work (radio cards) and community interests, one question at a time. Answers are saved only when the member chooses Save; "Prefer not to say" and blank answers are not stored, and only the member can read them (no staff screen shows them). A work answer replaces the free-text occupation the earlier screen asked.

**Status: built (Batch 1.1; Figma rebuild 6 December 2026).** The purpose of each question still needs the DPO's approval (BR-090).

BRD v1.1: FR-REG-026 to 033, FR-PROF-017; screens A15, A18.
