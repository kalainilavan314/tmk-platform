# Identity documents, review and appeal

The screen is `app/(member)/verify.tsx`, rebuilt to the owner's Figma design on 5 December 2026. It shows one step at a time:

| Figma | File | What it does |
|---|---|---|
| A04 | `DocumentChoice.tsx` | The account's document (a NIC account is checked against its NIC, a passport account against its passport), how photos are used, "What we keep and why", and consent before any upload (BR-008) |
| A05, A06 | `DocumentPhotos.tsx`, `UploadSlot.tsx` | One box per image the route needs: camera, or the phone's photos as the manual route (FR-VOI-007) |
| A17 | `UploadSlot.tsx`, `useDocumentUpload.ts` | An interrupted upload turns into "Paused at N%" with Retry; the photo stays in memory and the app's private cache, never the gallery, and is deleted once the server has it, or when it is replaced or the screen is left (FR-REG-034, 035, BR-020, BR-021) |
| A07 | `SelfieTips.tsx` | Tips and the agreement to a live selfie |
| A08 | `SelfieCamera.tsx` | The front camera live inside the gold oval; the member presses to capture, checks, then sends or retakes. Camera-only (FR-REG-014). No face detection runs on the phone |
| A09 | `ReviewSubmit.tsx` | Who, which photos and when the selfie was taken, the two-part declaration, submit; the server issues the receipt |
| A10 | `ReviewPending.tsx` | Red header with the receipt, the review's line, places to explore meanwhile |
| A11 | `NeedsUpdate.tsx` | What the reviewer asked for, a box for each named photo, the accepted items locked; resubmit once every named photo is new |
| A12 | `IdentityApproved.tsx` | Welcome, what is verified, the optional profile questions and the card |
| (none) | `UnableToVerify.tsx` | The reason, one appeal while appeals are open (FR-IDV-013), the decision history (`DecisionHistory.tsx`) |

`parts.tsx` holds the small shared pieces (pills, notice panels, icon rows, tick box). `pickImage.ts` takes and re-encodes photos (`prepareImage` also serves the live selfie) and `discardImage`/`discardFile` remove cached copies.

**Status: built (Batch 21; A17 in Batch 1.1; Figma rebuild 5 December 2026).** M01: after each upload the server returns capture advice (blur, darkness, glare, size), shown under the photo; the photo still counts. M05 assisted verification is `app/(member)/verify/assisted.tsx`, behind `assisted_verification`: offered on every step, and first when the camera is refused or three photos were flagged in this visit. Not built: OCR of the NIC number (M02, OD-42), switching an account to the other document, a support contact channel (A10's "Contact support"), edge visibility, the 10-working-day appeal target; the flagged-photo count is kept for the visit only.

BRD v1.1: FR-REG-001 to 036, FR-IDV-001 to 017; screens A03 to A17, M01 to M05.
