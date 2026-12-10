# Events, town halls and appointments

Built to the Figma design (December 2026):

- `EventCard.tsx`: an event in E01's list (the next one large, with its soft-red cover), and `eventStatus`, the pill an event shows.
- `EventDateBadge.tsx`: E01's 133 × 55 date badge.
- `EventFilterSheet.tsx`: E05 Filters (area, date, type, "only events I have replied to") and how they map to `GET /v1/events`.

The screens are `app/(member)/(tabs)/events.tsx` (E01), `app/(member)/events/[id].tsx` (E06), `app/(member)/events/[id]/rsvp.tsx` (E07) and `app/(member)/events/[id]/pass.tsx` (E08).

Not built, because nothing records them yet: E02's map (events have no location coordinates and the app has no map service), an event photo, distance, "Add to calendar", directions, E05's Participation filter and Sports type (events have no audience field or sports type), and E07's reminder and accessibility-support switches. "Save offline" on E08 is not built.

BRD v1.1: FR-EVT-001 to 018, FR-THL-001 to 009 (M21 to M23), FR-APT-001 to 007 (M41, M42).
