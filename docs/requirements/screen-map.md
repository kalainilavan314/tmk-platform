# Screen map

Every screen in BRD v1.1 (174), the app and place it belongs in, its module and phase (BRD §2 scope table, §20.2), and where it stands. A screen is built once, in the place given here; where the BRD describes two screens that overlap, the note says how they share one place. Update the status in the same commit that builds a screen.

Built screens are in the Expo member and staff apps and the Next.js dashboard; none of them is released yet. The live PWA (`app/`) is not the target for new screens.

| App | Screens | Built |
|---|---|---|
| Member app | 112 | 107 |
| Staff app | 18 | 18 |
| Dashboard | 44 | 43 |
| **All** | **174** | **168** |

Counted on 20 November 2026, after the Phase 3 build. Three staff app screens (S11, S12, S15) are built on the dashboard rather than in the app. The six not built wait on outside decisions: C04's wallet pass (INT-03), M02 NIC reading (OD-42), M03 selfie and face match (OD-28, OD-29), and card payments M51, M52 and D11 (OD-27, OD-40; the owner chose bank transfer only). Phase 2 and 3 modules stay behind their switches until their gates.

Status: **Built**; **API built** (the endpoint exists and is tested, only the screen is missing); **Partly built**; **To build**; **Blocked** (waits on the decision or integration named).


## Member app

| Screen | Name | Module | Phase | Status | Place | Note |
|---|---|---|---|---|---|---|
| A01 | Welcome and language | Sign-in and account (SC-01) | 1 | Built | `apps/member-mobile/app/(auth)/welcome.tsx` |  |
| A02 | Sign in | Sign-in and account (SC-01) | 1 | Built | `apps/member-mobile/app/(auth)/sign-in.tsx` |  |
| A03 | Create account | Sign-in and account (SC-01) | 1 | Built | `apps/member-mobile/app/(auth)/register.tsx` |  |
| A04 | Identity document route | Identity verification (SC-02) | 1 | Built | `apps/member-mobile/app/(member)/verify.tsx` |  |
| A05 | NIC upload | Identity verification (SC-02) | 1 | Built | `apps/member-mobile/app/(member)/verify.tsx` |  |
| A06 | Passport upload | Identity verification (SC-02) | 1 | Built | `apps/member-mobile/app/(member)/verify.tsx` |  |
| A07 | Before your selfie | Identity verification (SC-02) | 1 | Built | `apps/member-mobile/app/(member)/verify.tsx` |  |
| A08 | Take selfie | Identity verification (SC-02) | 1 | Built | `apps/member-mobile/app/(member)/verify.tsx` |  |
| A09 | Review and submit | Identity verification (SC-02) | 1 | Built | `apps/member-mobile/app/(member)/verify.tsx` |  |
| A10 | Team review pending | Identity verification (SC-02) | 1 | Built | `apps/member-mobile/app/(member)/verify.tsx` |  |
| A11 | One item needs updating | Identity verification (SC-02) | 1 | Built | `apps/member-mobile/app/(member)/verify.tsx` |  |
| A12 | Identity approved | Identity verification (SC-02) | 1 | Built | `apps/member-mobile/app/(member)/verify.tsx` |  |
| A13 | Basic profile | Identity verification (SC-02) | 1 | Built | `apps/member-mobile/app/(auth)/register.tsx (date of birth, gender; mobile in profile/recovery-number.tsx)` |  |
| A14 | Your area | Identity verification (SC-02) | 1 | Built | `apps/member-mobile/app/(auth)/register.tsx (district, DS, GN, referral)` |  |
| A15 | Optional joining survey | Identity verification (SC-02) | 1 | Built to Figma, 6 Dec 2026 (DPO question-purpose approval pending) | `apps/member-mobile/app/(member)/setup/survey.tsx`, `src/features/setup/ChoiceCard.tsx` | One question at a time under a gold bar: work (radio cards) and community interests. "Prefer not to say" and blank answers are not stored; Skip works even when loading fails; "Why we ask and who sees it" explains each question. |
| A16 | Recover access | Sign-in and account (SC-01) | 1 | Built to Figma, 6 Dec 2026 | `apps/member-mobile/src/features/auth/RecoverAccess.tsx` (routes `app/(auth)/recover.tsx`, `assisted-recovery.tsx`) | Tabs for the SMS recovery code and assisted recovery. Figma's 12-character saved recovery code is not built: the code is the 6-digit SMS code to the confirmed number. |
| A17 | Upload interrupted | Identity verification (SC-02) | 1 | Built | `apps/member-mobile/src/features/identity/UploadSlot.tsx`, `useDocumentUpload.ts` | Per-file byte progress; an interrupted upload reads "Paused at N%" with Retry and retries the same photo; the app's cached copy is deleted after acknowledgement; server-acknowledged files remain received. |
| A18 | Resume setup | Identity verification (SC-02) | 1 | Built to Figma, 6 Dec 2026 | `apps/member-mobile/app/(member)/setup/index.tsx`, `src/features/setup/setupSteps.ts` | Five steps from the server's progress (account, document, selfie, review and submit or the update request, profile after approval); the next one opens, later ones are locked. Consent remains before document upload. |
| H01 | Home — active member | Home and inbox (SC-03) | 1 | Built exactly to Figma, 8 Dec 2026 | `apps/member-mobile/app/(member)/(tabs)/index.tsx`, `src/features/home/` | Red hero ("Active member - <GN>") with search (`app/(member)/search.tsx`, services only) and inbox; next step; four shortcuts in Figma's 63 px columns (locked ones show why); next event near you; newest official statement ("Signed statement · 2 hours ago", green shield only when the signature verifies). The Promise Tracker is not on Home (it stays in the Community hub). Five-item tab bar `src/components/MemberTabBar.tsx`. |
| H02 | Home — awaiting review | Home and inbox (SC-03) | 1 | Built to Figma, 6 Dec 2026 | `apps/member-mobile/app/(member)/(tabs)/index.tsx`, `src/features/home/AwaitingHome.tsx` | Review stage card (1–4 from the identity state, 4 = membership), what stays locked and why, and what is open now (gallery; official updates when on). |
| H03 | Notifications | Home and inbox (SC-03) | 1 | Built exactly to Figma, 8 Dec 2026 | `apps/member-mobile/app/(member)/notifications.tsx`, `src/components/PanelTabs.tsx` | All / Action needed (with its count) as Figma's 156 px tabs; Today and a red Earlier heading; Mark all read; titles medium and black (unread is spoken, not shown in bold, as in Figma). |
| H04 | Community Hub | Community hub (SC-04) | 1 shell, 2 services | Built exactly to Figma, 8 Dec 2026 | `apps/member-mobile/app/(member)/(tabs)/hub.tsx` | Figma's eight services as 113 px two-column tiles, 17 px apart (a locked one says why); Surveys shows "N open for you". "More services" lists the rest, including My reports and the area scorecard. Figma's tile icons are placeholders, so each service keeps its own icon. |
| H05 | My area | Community issues (SC-05) | 2 | Built exactly to Figma, 8 Dec 2026 | `apps/member-mobile/app/(member)/issues/index.tsx`, `src/features/issues/IssueCard.tsx`, `src/components/PanelTabs.tsx` | Behind `community_issues`. Map button (shows the division's outline, `src/features/area/GnOutlineMap.tsx`; issues carry no coordinates, so none are pinned); open issues, projects and this week's updates as figures; Issues / Projects / Updates as Figma's 98 px tabs; 129 px cards with the four-stage bar and "Updated 2 days ago · N following" ("Closed 20 Nov" when closed); Report a concern fixed at the bottom. |
| H06 | Local issue detail | Community issues (SC-05) | 2 | Built exactly to Figma, 8 Dec 2026 | `apps/member-mobile/app/(member)/issues/[id].tsx`, `src/features/issues/IssueStepper.tsx`, `src/features/issues/FollowIssueRow.tsx` | Pink cover with the status pill, title and public summary; the stepper Received / Reviewed / In progress / Resolved with the day and a short note; "N members follow this" (the whole row follows or stops following). Share sends only the moderated public summary. |
| H07 | Report a concern | Community issues (SC-05) | 2 | Built exactly to Figma, 8 Dec 2026 | `apps/member-mobile/app/(member)/issues/report.tsx` | Emergency numbers (119, 1990) first; category buttons in Figma's order (scroll sideways for the rest); one Location box (empty means the member's own GN division); the static outline map of their division; What is happening? (500 characters) with the count and the no-names line; the dashed Add a photo box (camera); Review report fixed at the bottom. The case title is taken from the first sentence of the description. |
| H08 | Review report | Community issues (SC-05) | 2 | Built exactly to Figma, 8 Dec 2026 | `apps/member-mobile/app/(member)/issues/review.tsx`, `src/features/issues/VisibilityChoice.tsx` | First photo as the cover (coral block without one); Details card with Edit (category, location, photo, then the text); Who can see this? as Figma's two cards, public first, Team only still the default; the "true as far as I know" tick must be ticked before Send report; Send report fixed at the bottom. |
| H09 | Report receipt and progress | Community issues (SC-05) | 2 | Built exactly to Figma, 8 Dec 2026 | `apps/member-mobile/app/(member)/issues/[id].tsx`, `src/features/issues/MyReportSection.tsx` | Same screen as H06 for the reporter: "My report" with category and visibility, Share (their own receipt, or the public summary once there is one); gold dashed receipt ("Sent 8 Nov 2026, 9:20 AM"); the stepper Received / Files check / Action requested / Closed; the Team message card; Add information and Withdraw report (only while the report is still with the GN collector; `POST /v1/issues/{id}/withdraw`, migration 0054). |
| H10 | Volunteer skills | Volunteering (SC-06) | 2 | Built exactly to Figma, 8 Dec 2026 | `apps/member-mobile/app/(member)/volunteer/skills.tsx` | Behind `volunteering`. Figma's eight skills in two rows of four (red with a tick when chosen); three free times; How far can you travel? drop-down; Anything we should know? (kept with the profile, migration 0054); the consent tick. No Save button: changes save by themselves while the tick is on; unticking withdraws consent and deletes the profile. |
| H11 | Volunteer opportunity | Volunteering (SC-06) | 2 | Built exactly to Figma, 9 Dec 2026 | `apps/member-mobile/app/(member)/volunteer/[id].tsx` | Pink cover with the state; the title; when / where ("Within your DS division") / what is needed with "Match" when the member's skills fit; the text card, whose grey line also gives what to bring and the team (FR-VOL-004, the owner's choice); Offer to help and Not this time. |
| H12 | My assignment | Volunteering (SC-06) | 2 | Built exactly to Figma, 9 Dec 2026 | `apps/member-mobile/app/(member)/volunteer/assignment/[id].tsx`, list in `volunteer/assignments.tsx` | Red header with the role and the state; report time, meeting point, team, what to bring; call desk (the team desk number, only once confirmed) and in-app messages; the evening-before reminder (6 PM Sri Lanka time, sent by the notifications task); Add to calendar (an .ics file made on the phone); Request a change or cancel. The list (not in Figma) also shows M30 election duties. |
| H13 | Community ideas | Ideas and surveys (SC-07) | 2 | Built exactly to Figma, 9 Dec 2026 | `apps/member-mobile/app/(member)/ideas/index.tsx`, `src/features/ideas/IdeaCard.tsx` | Behind `ideas_surveys`. Newest / Most supported / My ideas; cards with the category and time ("Education · 3 days ago"), Support with its count and the state pill; the moderation line; search in the header; Suggest an idea at the bottom (Figma's "Add information / Withdraw report" were copied from H09). Categories: migration 0056. Development proposals (M15) moved to Community → More services (`ideas/proposals.tsx`). |
| H14 | Take a survey | Ideas and surveys (SC-07) | 2 | Built exactly to Figma, 9 Dec 2026 | `apps/member-mobile/app/(member)/surveys/[id].tsx`, `src/features/surveys/SurveyForm.tsx` | Behind `ideas_surveys`. Survey name with "Question 2 of 5 · about 2 minutes", the progress bar, the question in 22 px, choices as cards (red edge and dot when chosen), how answers are reported, Back and Next question side by side. The privacy intro (FR-SRV-002) and the review before Send stay. |
| H15 | Learning and courses | Learning (SC-08) | 2 | Built exactly to Figma, 9 Dec 2026 | `apps/member-mobile/app/(member)/learning/index.tsx`, `src/features/learning/CourseCard.tsx`, `src/features/learning/offlineCourse.ts` | Behind `learning`. The bar of courses finished; Courses / My history; the gold Continue card with Resume; All courses with cover, lessons, minutes and languages; "Lessons you open stay readable offline" (each opened course is kept on the phone for its member). |
| H16 | Course lesson | Learning (SC-08) | 2 | Built exactly to Figma, 9 Dec 2026 | `apps/member-mobile/app/(member)/learning/[course]/[lesson].tsx` | Course name with "Lesson 3 of 6 · 4 min read" and the Aa text size; the bar; cover; the lesson; the Remember box with the lesson's key point (migration 0057, set on the dashboard's course form); Listen to this lesson (read aloud on the phone); Mark as complete; Previous / Next lesson. Going back keeps the lesson as the resume point (FR-LRN-003, replacing the Save and exit button). |
| H17 | Party fund contribution | Party fund (SC-09) | 2 | Built | `apps/member-mobile/app/(member)/fund/` | M1.4 bank slip intake |
| H18 | Contribution receipt | Party fund (SC-09) | 2 | Built | `apps/member-mobile/app/(member)/fund/receipt/[id].tsx` | M1.4 verified receipt card |
| H19 | Invite a member | Referrals (SC-10) | 2 | Built | `apps/member-mobile/app/(member)/referrals/invite.tsx` | Behind `invitations`; the invitation link opens `app/join/[token].tsx` |
| H20 | My referrals | Referrals (SC-10) | 2 | Built | `apps/member-mobile/app/(member)/referrals/` |  |
| H21 | Survey submitted | Ideas and surveys (SC-07) | 2 | Built exactly to Figma, 9 Dec 2026 | `apps/member-mobile/app/(member)/surveys/[id]/done.tsx` | The tick, Thank you, the gold survey receipt, what happens next (survey closes, area results combined, summary shared), Back to community and View in My activity. |
| E01 | Events list | Events (SC-11) | 1 | Built | `apps/member-mobile/app/(member)/(tabs)/events.tsx` |  |
| E02 | Events map | Events (SC-11) | 1 | Built | `apps/member-mobile/app/(member)/events/[id].tsx` |  |
| E03 | Event filters | Events (SC-11) | 1 | Built | `apps/member-mobile/app/(member)/events/[id].tsx` |  |
| E04 | Event detail | Events (SC-11) | 1 | Built | `apps/member-mobile/app/(member)/events/[id].tsx` |  |
| E05 | Your RSVP | Events (SC-11) | 1 | Built | `apps/member-mobile/app/(member)/events/[id].tsx` |  |
| E06 | Event pass | Events (SC-11) | 1 | Built | `apps/member-mobile/app/(member)/events/[id]/pass.tsx` |  |
| C01 | My member card | Membership card (SC-12) | 1 | Built | `apps/member-mobile/app/(member)/(tabs)/card.tsx` |  |
| C02 | Show secure code | Membership card (SC-12) | 1 | Built | `apps/member-mobile/app/(member)/card/code.tsx` | Live 60-second signed QR, circular timer, temporary brightness. |
| C03 | Card while offline | Membership card (SC-12) | 1 | Built (display only) | `apps/member-mobile/app/(member)/(tabs)/card.tsx`, `apps/member-mobile/app/(auth)/welcome.tsx` | Encrypted saved copy with sync age; no offline QR or proof of current status. Offline scanning awaits OD-08. While the server cannot answer, the card tab asks again every 30 seconds. |
| C04 | Wallet and share | Membership card (SC-12) | 1 | Share built; wallet blocked: INT-03 | `apps/member-mobile/app/(member)/card/share.tsx` | Public text and image export; no live QR or ID image; wallet pass pending. |
| C05 | My progress | Membership card (SC-12) | 1 | Built (confirmed records) | `apps/member-mobile/app/(member)/card/progress.tsx` | Join, verified identity and attended events; training completion awaits a verified source. No ranking or points. |
| C06 | Card not available | Membership card (SC-12) | 1 | Built | `apps/member-mobile/app/(member)/(tabs)/card.tsx` |  |
| G01 | Gallery albums | Gallery (SC-13) | 1 | Built | `apps/member-mobile/app/(member)/(tabs)/gallery.tsx` |  |
| G02 | Album detail | Gallery (SC-13) | 1 | Built | `apps/member-mobile/app/(member)/gallery/[id].tsx` |  |
| G03 | Photo viewer and removal request | Gallery (SC-13) | 1 | Built | `apps/member-mobile/app/(member)/gallery/photo.tsx` |  |
| P01 | My profile | Profile (SC-14) | 1 | Built | `apps/member-mobile/app/(member)/(tabs)/profile.tsx` |  |
| P02 | Edit profile | Profile (SC-14) | 1 | Built | `apps/member-mobile/app/(member)/profile/edit.tsx` |  |
| P03 | Verification details | Profile (SC-14) | 1 | Built | `apps/member-mobile/app/(member)/profile/activity.tsx` |  |
| P04 | My activity | Profile (SC-14) | 1 | Built | `apps/member-mobile/app/(member)/profile/settings.tsx` |  |
| P05 | Account settings | Profile (SC-14) | 1 | Built | `apps/member-mobile/app/(member)/profile/settings.tsx` | M45 messages and channels are added here |
| P06 | Privacy and account | Profile (SC-14) | 1 | Built | `apps/member-mobile/app/(member)/profile/privacy.tsx` |  |
| M01 | Document capture assistant | AI-assisted identity screening (SC-21) | 1–2 | Built (server-side advice: blur, darkness, glare, size; edge visibility not built) | `apps/member-mobile/app/(member)/verify/` | Advice shown under each photo after upload; thresholds to tune on consented test photos (DEP-16) |
| M02 | Confirm extracted NIC number | AI-assisted identity screening (SC-21) | 1–2 | Blocked: OD-42 (OCR provider) | `apps/member-mobile/app/(member)/verify/` |  |
| M03 | Guided liveness capture | AI-assisted identity screening (SC-21) | 1–2 | Blocked: OD-28, OD-29 (biometrics) | `apps/member-mobile/app/(member)/verify/` |  |
| M04 | Verification appeal | AI-assisted identity screening (SC-21) | 1–2 | Built (feature-gated) | `apps/member-mobile/app/(member)/verify/appeal.tsx` | Uses `/v1/identity/me/review/appeal`; shows decision reasons and 10-working-day target. |
| M05 | Assisted verification request | AI-assisted identity screening (SC-21) | 1–2 | Built (feature-gated `assisted_verification`; OD-04 recommendation as [ASSUMPTION]) | `apps/member-mobile/app/(member)/verify/assisted.tsx` | Offered on the photo screen when the camera is refused or three photos were flagged, and always on request; no ID data in the request; needs a code-confirmed number |
| M06 | My Household / எனது குடும்பம் | My Household (SC-22) | 2 | Built | `apps/member-mobile/app/(member)/household/` | Verified members only; household ID (`HH-`) with its District, DS and GN; the first adult becomes head when the head leaves |
| M07 | Add household member | My Household (SC-22) | 2 | Built | `apps/member-mobile/app/(member)/household/` | Children as guardian-managed minimum records (first name, relationship, birth year; OD-31 recommendation); adults join only by invitation and describe themselves (OD-30) |
| M08 | Invite adult member | My Household (SC-22) | 2 | Built | `apps/member-mobile/app/(member)/household/` | Member code or the phone's share sheet; the inviter never sees the invitee's name before they accept |
| M09 | Household invitation response | My Household (SC-22) | 2 | Built | `apps/member-mobile/app/(member)/household/` |  |
| M10 | Household privacy and consent | My Household (SC-22) | 2 | Built | `apps/member-mobile/app/(member)/household/` | Change log for the household's adults; correct and erase; caseworker consent given by the head, withdrawn by any adult |
| M11 | Community Support / சமூக உதவி | Community Support (SC-23) | 2 | Built | `apps/member-mobile/app/(member)/support/` | Behind `community_support`; the folder is `support/` (the Home tile's name) |
| M12 | Request support | Community Support (SC-23) | 2 | Built | `apps/member-mobile/app/(member)/support/request.tsx` |  |
| M13 | Support case status | Community Support (SC-23) | 2 | Built | `apps/member-mobile/app/(member)/support/[id].tsx` |  |
| M14 | Support complaint or appeal | Community Support (SC-23) | 2 | Built | `apps/member-mobile/app/(member)/support/[id].tsx` | Complaint or appeal from the case status screen |
| M15 | Our Development Ideas / எமது அபிவிருத்தி யோசனைகள் | Development ideas (SC-24) | 2 | Built | `apps/member-mobile/app/(member)/ideas/proposals/` | Decided: shares the Ideas area with H13 |
| M16 | Submit development proposal | Development ideas (SC-24) | 2 | Built | `apps/member-mobile/app/(member)/ideas/proposals/` | Decided: shares the Ideas area with H13 |
| M17 | Proposal detail and stage | Development ideas (SC-24) | 2 | Built | `apps/member-mobile/app/(member)/ideas/proposals/` | Decided: shares the Ideas area with H13 |
| M18 | Promise Tracker / வாக்குறுதி முன்னேற்றக் கண்காணிப்பு | Promise Tracker (SC-25) | 2 | Built | `apps/member-mobile/app/(member)/promises/` | Behind `promises` |
| M19 | Promise detail | Promise Tracker (SC-25) | 2 | Built | `apps/member-mobile/app/(member)/promises/[id].tsx` |  |
| M20 | Area accountability scorecard | Accountability scorecard (SC-26) | 2 | Built | `apps/member-mobile/app/(member)/promises/scorecard.tsx` | Behind `scorecards` |
| M21 | Town hall live | Town hall (SC-27) | 2 | Built | `apps/member-mobile/app/(member)/town-halls/[id].tsx` | Behind `town_halls`; the live stream waits for OD-44 and DEP-20 (provider links shown once known) |
| M22 | Ask and vote | Town hall (SC-27) | 2 | Built | `apps/member-mobile/app/(member)/town-halls/[id].tsx` | Voice questions wait for OD-42 |
| M23 | Town hall archive | Town hall (SC-27) | 2 | Built | `apps/member-mobile/app/(member)/town-halls/` |  |
| M24 | Budgeting cycle overview | Participatory budgeting (SC-28) | 3 | Built | `apps/member-mobile/app/(member)/budgeting/index.tsx`, `budgeting/[id].tsx` | Behind `participatory_budgeting` (G3); consultation label; receipt check |
| M25 | Budget project detail | Participatory budgeting (SC-28) | 3 | Built | `apps/member-mobile/app/(member)/budgeting/projects/[id].tsx` | Reviews, allocation, spending and completion evidence |
| M26 | Cast budgeting ballot | Participatory budgeting (SC-28) | 3 | Built | `apps/member-mobile/app/(member)/budgeting/[id]/ballot.tsx` | Online only; receipt code shown once, copy kept on the device |
| M27 | Budgeting results | Participatory budgeting (SC-28) | 3 | Built | `apps/member-mobile/app/(member)/budgeting/[id]/results.tsx` | Certified totals only; counts hidden under 10 ballots |
| M29 | Election information | Election mode (SC-30) | 2 | Built | `apps/member-mobile/app/(member)/election.tsx` | Behind `election_mode`; Election Commission dates, notices and links only, labelled; Home banner `src/features/election/ElectionBanner.tsx`. [ASSUMPTION] DEP-19: the switch stays off until the legal opinion is recorded |
| M28 | Tamil AI Assistant | Tamil AI assistant (SC-29) | 3 | Built (answers wait on OD-42: AI_PROVIDER is `none` until a provider is chosen) | `apps/member-mobile/app/(member)/assistant/` (index, help) | Opened from the top-bar button beside the inbox while `ai_assistant` is on |
| M30 | Duty roster and shift check-in | Election mode (SC-30) | 2 | Built | `apps/member-mobile/app/(member)/volunteer/assignments.tsx` | Behind `election_roster`; decided: election duties listed with H12 My assignment |
| M31 | My committees | Wings and committees (SC-31) | 3 | Built | `apps/member-mobile/app/(member)/committees/index.tsx` | Behind `committees`; Tier 5 approves each wing and committee |
| M32 | Committee space | Wings and committees (SC-31) | 3 | Built | `apps/member-mobile/app/(member)/committees/[id]/` | Moderated threads at `[id]/thread/[threadId]`; no direct messages (OS-17) |
| M35 | Alerts and safety | Disaster support (SC-34) | 3 (alert relay may move to 2) | Built | `apps/member-mobile/app/(member)/alerts/` | Behind `disaster_alerts`; open to everyone signed in. Alerts by home area or a chosen District/DS/GN (never GPS), alert detail, 90-day history, shelters, relief volunteering (`alerts/volunteer`), last alerts kept on the phone with their time; Home banner |
| M36 | Emergency help request | Disaster support (SC-34) | 3 (alert relay may move to 2) | Built | `apps/member-mobile/app/(member)/alerts/help.tsx` | Emergency numbers work offline; the request becomes an urgent Community Support case (fails closed while `community_support` is off) |
| M37 | Blood donor enrolment | Blood donors (SC-35) | 3 | Built | `apps/member-mobile/app/(member)/blood-donors/` | Behind `blood_donors`; OD-39 built as the BRD's recommendation [ASSUMPTION]; go-live still needs OD-39 and DEP-18 |
| M38 | Donation request response | Blood donors (SC-35) | 3 | Built | `apps/member-mobile/app/(member)/blood-donors/requests/[id].tsx` | Contact passed on only after accept with consent |
| M33 | Membership renewal | Renewal and certificates (SC-33) | 2–3 | Built (feature-gated `renewal`; OD-43 recommendation as [ASSUMPTION]) | `apps/member-mobile/app/(member)/renewal/index.tsx` | Contact and area only, never documents (BR-136); notices 30 and 7 days before; 60-day grace, then Inactive with reactivation by confirming |
| M34 | My certificates | Renewal and certificates (SC-33) | 2–3 | Built (feature-gated `renewal`) | `apps/member-mobile/app/(member)/renewal/certificates.tsx`, `renewal/certificate/[id].tsx`; public check `apps/member-mobile/app/certificate/[token].tsx` | Membership, event-participation and volunteer-service certificates; PDF with a verification QR; never an NIC or passport number |
| M39 | Livelihood and welfare guide | Livelihood guide (SC-36) | 3 | Built | `apps/member-mobile/app/(member)/livelihood/index.tsx` | Behind `livelihood_guide` |
| M40 | Guide entry detail | Livelihood guide (SC-36) | 3 | Built | `apps/member-mobile/app/(member)/livelihood/[id].tsx` | Behind `livelihood_guide` |
| M41 | Meet your representative | Meet your representative (SC-37) | 3 | Built | `apps/member-mobile/app/(member)/representatives/index.tsx`, `[id].tsx` | Behind `representatives` |
| M42 | Book or manage appointment | Meet your representative (SC-37) | 3 | Built | `apps/member-mobile/app/(member)/representatives/book.tsx`, `appointments/` | Behind `representatives` |
| M43 | Voice report | Voice and low bandwidth (SC-38) | 1 manual alternatives, 3 voice | Built | `apps/member-mobile/app/(member)/issues/report.tsx` (voice mode of H07) | Decided: a voice option inside H07, not a second report screen. On-device recognition only (`expo-speech-recognition`); shown while `voice_reports` is on |
| M44 | Accessibility and data saver | Voice and low bandwidth (SC-38) | 1 manual alternatives, 3 voice | Built (text size and data saver; voice in Phase 3) | `apps/member-mobile/app/(member)/profile/accessibility.tsx` | In-app text size (Standard, Large, Larger) and a data saver that loads gallery photos on tap; stays on the device |
| M45 | Messages and channels | SMS and WhatsApp (SC-39) | 1 SMS, 2 WhatsApp | Built (preferences; SMS waits on INT-01, push on INT-02, WhatsApp in Phase 2) | `apps/member-mobile/app/(member)/profile/settings.tsx (channels, with P05)` | Independent push/SMS toggles per category; no second preferences screen. Decided: extends the P05 settings screen; no second preferences screen. |
| M46 | Diaspora participation | Diaspora (SC-40) | 3 | Built | `apps/member-mobile/app/(member)/diaspora/` | Behind `diaspora`; registration at `diaspora/register`; contributions from abroad stay off (OD-40) |
| M47 | Official updates | Official content and fact-checks (SC-41) | 2 | Built | `apps/member-mobile/app/(member)/official/updates/` | Behind `official_content` (Phase 3 switch); "Official statement" only where the Ed25519 signature verifies; full revision history. [ASSUMPTION] INT-24: key in a server setting until a KMS |
| M48 | Check or report a statement | Official content and fact-checks (SC-41) | 2 | Built | `apps/member-mobile/app/(member)/official/` | Checking by code or link (`official/check.tsx`, behind `official_content`) and reporting (behind `fact_checks`); a check link opens the public page `apps/member-mobile/app/check/[code].tsx`, no account needed |
| M49 | Devices and sessions | Account and device security (SC-42) | 1 | Built (remote revocation) | `apps/member-mobile/app/(member)/profile/security.tsx` | Confirmed session termination; device file wipe and passkeys await INT-02/INT-09. |
| M50 | Security alerts | Account and device security (SC-42) | 1 | Built | `apps/member-mobile/app/(member)/profile/security.tsx` |  |
| M51 | Card payment handoff | Payment gateway (SC-43) | 3, subject to OD-27 | Blocked: OD-27, OD-40 (payments) | `apps/member-mobile/app/(member)/fund/payment/` |  |
| M52 | Payment result and receipt | Payment gateway (SC-43) | 3, subject to OD-27 | Blocked: OD-27, OD-40 | `apps/member-mobile/app/(member)/fund/payment/` |  |

## Staff app

| Screen | Name | Module | Phase | Status | Place | Note |
|---|---|---|---|---|---|---|
| S01 | Staff sign-in and role context | Staff app (SC-19) | 1–2 | Built | `apps/member-mobile/app/(auth)/sign-in.tsx`, `apps/member-mobile/app/(member)/staff/_layout.tsx` |  |
| S02 | Tasks and area dashboard | Staff app (SC-19) | 1–2 | Built | `apps/member-mobile/app/(member)/staff/(tabs)/index.tsx` |  |
| S03 | Member support lookup | Staff app (SC-19) | 1–2 | Built | `apps/member-mobile/app/(member)/staff/lookup.tsx` |  |
| S04 | Assisted verification session | AI-assisted identity screening (SC-21) | 1–2 | Built (feature-gated `assisted_verification`; OD-04 recommendation as [ASSUMPTION]) | `apps/member-mobile/app/(member)/staff/assisted-verification/` | Witness checklist must be complete; photos only on the member's phone or an office device, through the evidence vault; the review is decided in W01/W02 by someone other than the witness |
| S05 | Field case capture | Field operations (SC-32) | 2 | Built | `apps/member-mobile/app/(member)/staff/field-visits/` | Behind `field_visits`; saved on the phone first and sent when online |
| S06 | Field visit record | Field operations (SC-32) | 2 | Built | `apps/member-mobile/app/(member)/staff/field-visits/` |  |
| S07 | Offline sync and conflicts | Field operations (SC-32) | 2 | Built | `apps/member-mobile/app/(member)/staff/field-visits/sync.tsx` |  |
| S08 | Attendance scanner (GAP-01) | Staff app (SC-19) | 1–2 | Built | `apps/member-mobile/app/(member)/staff/(tabs)/check-in.tsx` | Also works offline: scans are queued on the phone and judged by the server at their recorded time, once the STF-01 replay window is approved; waiting scans are settled on the dashboard event page. The tab sends scans left from any event |
| S09 | Attendance roster and exceptions | Staff app (SC-19) | 1–2 | Built | `apps/member-mobile/app/(member)/staff/roster/[id].tsx` |  |
| S10 | Volunteer assignment manager | Staff app (SC-19) | 1–2 | Built | `apps/member-mobile/app/(member)/staff/volunteers/`, `apps/admin-web/src/app/(staff)/volunteering/` | Managers answer offers and see volunteers in the staff app; opportunities are created on the dashboard |
| S11 | Referral intake and screening | Community Support (SC-23) | 2 | Built (dashboard) | `apps/admin-web/src/app/(staff)/support/new/` | Intake on the dashboard; the public request form is `apps/member-mobile/app/help/support.tsx` (`/help/support`, no account) |
| S12 | Assistance case file | Community Support (SC-23) | 2 | Built (dashboard) | `apps/admin-web/src/app/(staff)/support/[id]/` | The case file on the dashboard: intake staff see only the summary until a caseworker is assigned |
| S13 | Approvals and escalations | Staff app (SC-19) | 1–2 | Built | `apps/member-mobile/app/(member)/staff/(tabs)/approvals.tsx` |  |
| S14 | Operational notifications | Staff app (SC-19) | 1–2 | Built | `apps/member-mobile/app/(member)/staff/(tabs)/alerts.tsx` |  |
| S15 | Election duty roster manager | Election mode (SC-30) | 2 | Built (dashboard) | `apps/admin-web/src/app/(staff)/roster/`, `apps/admin-web/src/app/(staff)/elections/[id]/roster/` | Shifts, offers, messages and cancellation on the dashboard; members answer and check in with M30 |
| S16 | Relief distribution record | Disaster support (SC-34) | 3 (alert relay may move to 2) | Built | `apps/member-mobile/app/(member)/staff/relief/` | relief.logistics; quantity checks against the store; AS- case or group, never a name; draft encrypted on the phone |
| S18 | Committee coordinator tools | Wings and committees (SC-31) | 3 | Built | `apps/member-mobile/app/(member)/staff/committees/` | Also at `committees/[id]/coordinate` for coordinators without a staff role (PRM-50 is committee-scoped) |
| S17 | Appointment calendar | Meet your representative (SC-37) | 3 | Built | `apps/member-mobile/app/(member)/staff/appointments/` | Behind `representatives`; also on the web at `/representatives/calendar` |

## Dashboard

| Screen | Name | Module | Phase | Status | Place | Note |
|---|---|---|---|---|---|---|
| W01 | Verification queue | Verification and roles (SC-15) | 1 | Built | `apps/admin-web/src/app/(staff)/verification/page.tsx` | Scoped, filtered and paginated review queue |
| W02 | Identity decision | Verification and roles (SC-15) | 1 | Built | `apps/admin-web/src/app/(staff)/verification/[id]/page.tsx` |  |
| W03 | GN case file | Case workspaces (SC-16) | 2 | Built | `apps/admin-web/src/app/(staff)/cases/` | One case file page for W03 to W08 (`cases/[id]`), forms by stage and permission |
| W04 | DS research | Case workspaces (SC-16) | 2 | Built | `apps/admin-web/src/app/(staff)/cases/` |  |
| W05 | District decision | Case workspaces (SC-16) | 2 | Built | `apps/admin-web/src/app/(staff)/cases/` |  |
| W06 | Regional plan | Case workspaces (SC-16) | 2 | Built | `apps/admin-web/src/app/(staff)/cases/` |  |
| W07 | Final approval | Case workspaces (SC-16) | 2 | Built | `apps/admin-web/src/app/(staff)/cases/` |  |
| W08 | Implementation and closure | Case workspaces (SC-16) | 2 | Built | `apps/admin-web/src/app/(staff)/cases/` |  |
| W09 | Role, area and permission assignment | Verification and roles (SC-15) | 1 | Built | `apps/admin-web/src/app/(staff)/access/page.tsx` |  |
| D01 | Admin home and work queues | Administration (SC-17, SC-20) | 1–3 | Built | `apps/admin-web/src/app/(staff)/page.tsx` | Area-scoped queues refresh each minute; community reports have filtered pagination, record detail, audited access and an immutable submission-area snapshot. |
| D02 | Member and household administration | My Household (SC-22) | 2 | Built | `apps/admin-web/src/app/(staff)/members/` | Read-only by design until a household management permission exists; opening needs the household's caseworker consent |
| D03 | Identity screening panel | AI-assisted identity screening (SC-21) | 1–2 | Built | `apps/admin-web/src/app/(staff)/verification/[id]/page.tsx` | Shown on the W02 review page |
| D04 | Duplicate investigation workspace | AI-assisted identity screening (SC-21) | 1–2 | Built | `apps/admin-web/src/app/(staff)/duplicates/` | Paginated investigations and case decisions |
| D05 | Verification appeals queue | AI-assisted identity screening (SC-21) | 1–2 | Built | `apps/admin-web/src/app/(staff)/appeals/` | Paginated appeals and decision records |
| D06 | Membership activation console (GAP-02) | Membership activation (§9, BR-097) | 1 | Built | `apps/admin-web/src/app/(staff)/membership/` |  |
| D07 | Event console (GAP-03) | Administration (SC-17, SC-20) | 1–3 | Built | `apps/admin-web/src/app/(staff)/events/` | Paginated list, create, edit, audited roster CSV, cancellation |
| D08 | Gallery console and removal queue (GAP-04) | Administration (SC-17, SC-20) | 1–3 | Built | `apps/admin-web/src/app/(staff)/gallery/` | Paginated album and 24h removal queues, protected display-size preview |
| D09 | Notification and messaging composer (GAP-05) | Administration (SC-17, SC-20) | 1–3 | Built | `apps/admin-web/src/app/(staff)/messages/` | Paginated bilingual broadcasts with area and effective staff-authorization-tier targeting, live reach, final reach recalculation, approval and audited dispatch. No member ranking. |
| D10 | Finance queue and ledger (GAP-06) | Administration (SC-17, SC-20) | 1–3 | Built | `apps/admin-web/src/app/(staff)/finance/` | M1.4 two-person reconciliation queue and ledger; P3 readiness at `/finance-readiness` |
| D11 | Payment reconciliation | Payment gateway (SC-43) | 3, subject to OD-27 | Blocked: OD-27, OD-40 | `apps/admin-web/src/app/(staff)/finance/payments/` |  |
| D12 | Moderation and fact-check queue (GAP-07) | Official content and fact-checks (SC-41) | 2 | Built | `apps/admin-web/src/app/(staff)/moderation/` | One queue: ideas, proposals, case summaries, added information, fact-checks and moderation appeals; publish an edited (redacted) version |
| D13 | Assistance case management | Community Support (SC-23) | 2 | Built | `apps/admin-web/src/app/(staff)/support/` | Behind `community_support`; the folder is `support/` |
| D14 | Assistance programmes and criteria | Community Support (SC-23) | 2 | Built | `apps/admin-web/src/app/(staff)/support/programmes/` | Staff statistics at `support/statistics`; public district counts on `/help/support`, groups under 10 hidden |
| D15 | Development proposal review | Development ideas (SC-24) | 2 | Built | `apps/admin-web/src/app/(staff)/development/` |  |
| D16 | Promise Tracker administration | Promise Tracker (SC-25) | 2 | Built | `apps/admin-web/src/app/(staff)/promises/` | Delay and status report at `promises/report` |
| D17 | Scorecard publication | Accountability scorecard (SC-26) | 2 | Built | `apps/admin-web/src/app/(staff)/scorecards/` |  |
| D18 | Town hall production and moderation | Town hall (SC-27) | 2 | Built | `apps/admin-web/src/app/(staff)/town-halls/` |  |
| D19 | Budgeting administration | Participatory budgeting (SC-28) | 3 | Built | `apps/admin-web/src/app/(staff)/budgeting/` | Cycles, projects, recount, two-person certification, allocations, spending |
| D20 | Assistant knowledge base | Tamil AI assistant (SC-29) | 3 | Built | `apps/admin-web/src/app/(staff)/assistant/` |  |
| D21 | AI model registry and monitoring | AI-assisted identity screening (SC-21) | 1–2 | Built | `apps/admin-web/src/app/(staff)/ai-models/` |  |
| D22 | Election mode administration | Election mode (SC-30) | 2 | Built (periods, silence windows, notices; duty roster, polling information and period report have no API yet) | `apps/admin-web/src/app/(staff)/elections/` |  |
| D23 | Committees and wings administration | Wings and committees (SC-31) | 3 | Built | `apps/admin-web/src/app/(staff)/committees/` | Diaspora events and counts at `committees/diaspora` |
| D24 | Field operations oversight | Field operations (SC-32) | 2 | Built | `apps/admin-web/src/app/(staff)/field/` | Counts by area and month; visits deleted after 12 months (OD-38) |
| D26 | Disaster alerts and relief logistics | Disaster support (SC-34) | 3 (alert relay may move to 2) | Built | `apps/admin-web/src/app/(staff)/disaster/` | Alert composer, 6-hour stale flag, checks and withdrawal, shelters, relief stock and distributions, relief volunteers |
| D27 | Blood request desk | Blood donors (SC-35) | 3 | Built | `apps/admin-web/src/app/(staff)/blood-requests/` | Partner desk (PRM-55) and Tier 5 oversight (`donor.oversight` [ASSUMPTION]); counts only until a donor consents |
| D25 | Renewals and certificates | Renewal and certificates (SC-33) | 2–3 | Built (feature-gated `renewal`) | `apps/admin-web/src/app/(staff)/renewals/` | Due list by phase with grace periods; issue, revoke and reissue certificates with a reason (PRM-52) |
| D30 | Official content publishing and signing | Official content and fact-checks (SC-41) | 2 | Built | `apps/admin-web/src/app/(staff)/publishing/` | Draft, image, sign and publish, corrections and withdrawal; Tier 5 registers publishers at `publishing/publishers/`. [ASSUMPTION] INT-24: one Ed25519 key in `CONTENT_SIGNING_KEY` until a KMS; without it signing is refused |
| D28 | Livelihood guide content | Livelihood guide (SC-36) | 3 | Built | `apps/admin-web/src/app/(staff)/livelihood/` | Behind `livelihood_guide` |
| D29 | Representatives and appointments | Meet your representative (SC-37) | 3 | Built | `apps/admin-web/src/app/(staff)/representatives/` | Behind `representatives` |
| D31 | Security centre | Account and device security (SC-42) | 1 | Built | `apps/admin-web/src/app/(staff)/access-reviews/page.tsx` |  |
| D32 | Analytics dashboards | Administration (SC-17, SC-20) | 1–3 | Built (Phase 1 operational figures; further dashboards and exports later) | `apps/admin-web/src/app/(staff)/analytics/` | Registration, identity reviews, review queue and event attendance for the viewer's areas; groups of 1 to 9 hidden |
| D33 | Audit log viewer | Administration (SC-17, SC-20) | 1–3 | Built | `apps/admin-web/src/app/(staff)/audit/page.tsx` |  |
| D34 | Geography and configuration | Administration (SC-17, SC-20) | 1–3 | Built | `apps/admin-web/src/app/(staff)/settings/` | Feature flags and read-only district → DS → GN registry |
| D35 | Policy and consent register | Administration (SC-17, SC-20) | 1–3 | Built (data-subject request register; policy approvals and consent statistics have no API yet) | `apps/admin-web/src/app/(staff)/privacy/` |  |
