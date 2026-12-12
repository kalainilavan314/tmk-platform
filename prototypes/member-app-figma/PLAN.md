# My People (என் மக்கள்) — Mobile App Plan, A to Z

Member app for iOS and Android, from one codebase. A staff app follows from the same codebase (BRD §15A.5, option B).

## A. Sources this plan follows
- BRD MP-BRD-001 v1.1 (stack, rules, personas, security)
- Feature and Function List MPFEA001, Phase 2 and Phase 3 lists
- Screen Inventory MPSCR001 (174 screens: 112 member, 18 staff, 44 web)
- Figma: Member · Events/Card, Gallery/Profile, New modules M01–M52 (frames 440 × 956 pt)

## B. Design rule: the Figma file is the source of truth
- Colours, type sizes, radii and spacing are copied 1:1 into `src/theme/tokens.ts` (red #B80F16, gold #F7BC00 / #FFD452, canvas #F8F5F3, border #D6CCC9, text #212121, muted #716467 …).
- Fonts: **Anek Tamil** and **Anek Latin**, the same fonts used in Figma. The app picks Anek Tamil automatically for Tamil text.
- Sizes are in points at the Figma scale (iPhone Pro Max, 440 pt wide). On narrower phones, layouts stretch sideways and text keeps its Figma size.
- Next step: use the **Figma Dev Mode MCP** (connected) to read the exact auto-layout padding, gaps, variables and icon SVGs for every frame, and correct any differences.
- Where the Figma frames disagree with the BRD, the BRD rule wins and is listed in section V.

## C. Technology (BRD §15A.2)
| Layer | Choice |
|---|---|
| App | React Native + **Expo SDK 58**, TypeScript, Expo Router |
| Fonts | @expo-google-fonts/anek-tamil, anek-latin |
| State / offline | Zustand + AsyncStorage now; encrypted SQLite cache for the offline card later |
| Secrets | expo-secure-store (Keychain / Keystore) |
| Camera | expo-camera (permission asked only when needed) |
| QR | react-native-qrcode-svg; signed tokens issued by the server |
| Push | expo-notifications (FCM / APNs) |
| Maps | MapLibre with self-hosted tiles (static schematic for now) |
| Builds | EAS Build / Submit / Update (no Mac needed to build for iOS) |
| Backend | FastAPI `/v1`, PostgreSQL, Redis/Celery (separate project) |

## D. Easy use for every member (low literacy, elders, shared phones)
1. **Language first**: a big தமிழ் / English choice before any form, with both languages on screen.
2. **Voice guide**: a 🔊 button in every header reads the screen aloud in Tamil or English.
3. **Large text**: Normal / Large / Extra large (up to 150% in-app, plus the phone's own setting).
4. **One main action per screen**, a full-width button 50 pt high; every touch target is at least 44 pt.
5. **Icons always come with words**, and status always comes with text and colour (never colour alone).
6. **Low data mode** hides photos until tapped (3G areas).
7. Haptic feedback on key actions; emergency numbers shown first in Community Support.
8. Screen-reader labels on every control (VoiceOver / TalkBack).

## E. Built in this first version (member app)
| ID | Screen | Status |
|---|---|---|
| A01 | Welcome and language | built (no Figma frame, same style) |
| A02 | Sign in (NIC old/new, passport check) | built |
| H01 | Home: next step, quick actions, nearby event, community | built (no Figma frame) |
| H04 | Community hub | built |
| E01–E08 | Events list, map, filters, detail, RSVP, pass | built from Figma |
| C01–C06 | Card, secure code (60 s, screenshot block, brightness), offline, wallet/share, progress, not available | built from Figma |
| G01–G03 | Albums, album, photo viewer + removal request | built from Figma |
| P01–P06 | Profile, edit, verification, activity, settings, privacy | built from Figma |
| M11 | Community Support | built from Figma |
| M44 | Easy use settings (in P05) | built |
| Others | "Coming soon" screen for Phase 2/3 modules | built |

## F. Build order (matches the soft-launch plan)
1. **Week 1**: exact pass against Figma Dev Mode for every built screen; A03–A18 registration (NIC/passport upload, selfie, review status, area picker District → DS → GN from the village list), M04 appeal, M45 channels.
2. **Week 2**: M01 capture assistant, M02 NIC OCR confirm, M03 guided liveness, H17/H18 party fund (bank slip), M51/M52 gateway (after OD27), C04 PDF, C05 data.
3. **Week 3**: connect to the `/v1` API, push notifications, offline card cache, crash reporting (Sentry), store listings.
4. **Phase 2**: household M06–M10, support M12–M14, ideas M15–M17, promises M18–M20, town hall M21–M23, election M29–M30, official content M47–M48.
5. **Phase 3**: budgeting M24–M27, AI assistant M28, committees M31–M32, safety M35–M36, blood donors M37–M38, welfare M39–M40, representatives M41–M42, voice report M43, diaspora M46.
6. **Staff app** (second target in the same repo): S01, S02, S03, S08, S09, S13, S14 first.

## G. Android and iOS setup
- Package / bundle ID: `lk.mypeople.member` (confirm the party's legal entity for the store accounts).
- iOS: Face ID and camera permission texts in Tamil and English (`locales/`), no tablet layout at launch.
- Android: background location, contacts and microphone are blocked (BRD OS04, OS18); adaptive icon on brand red.
- Test devices: low-end Android (2–3 GB RAM, Android 10+), mid-range Android, iPhone SE (small screen), iPhone Pro Max (Figma size).
- Release: EAS internal builds for the pilot GN divisions → TestFlight / Play internal testing → public listing.

## H. Security (enforced on the server; the app supports it)
15-minute tokens with refresh in secure storage; certificate pinning; screenshots blocked on the secure code; QR signed by the server (HMAC-SHA256) every 60 s; no NIC, phone or address on any shareable card; sign-out clears shared phones.

## I. Quality gates before release
Typecheck, lint and `expo-doctor` clean (they pass today); every string present in both languages (the build fails otherwise); Tamil wording checked by a native reviewer; WCAG 2.2 AA check; side-by-side screenshots against each Figma frame.

## V. Figma vs BRD differences to confirm
1. The 5th tab is labelled "Events" in Figma; the app uses **Profile** (BRD CON-01).
2. G03 shows a download button; BRD GAL forbids photo download, so it is left out.
3. BRD tokens list navy #0F2942; the Figma uses red/gold. The app follows Figma.
4. The membership card artwork supplied separately uses a "WTL-" ID and a different logo; the app uses the Figma card with the "MP-" ID (BRD risk register).
5. No Figma frames yet for A01–A18, H01–H21: built in the same style. Please share them if they exist.
