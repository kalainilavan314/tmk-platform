# My People — member app built from the Figma design (prototype)

An Expo SDK 58 app (Expo Router, TypeScript) that rebuilds the member app screen by screen from the Figma file
"My People — Member App Design System" (frames 440 × 956 pt, sizes used 1:1). Tamil and English, for Android and iOS.

**Status: prototype on mock data.** It does not call `/v1` yet. The live app is still `apps/member-mobile`. This
folder sits outside the npm workspaces (`apps/*`, `packages/*`) on purpose, with its own `package-lock.json`, so it
changes nothing in the root install or CI.

## Run it

```bash
cd prototypes/member-app-figma
npm install
npx expo start          # press a / i, or w for web
```

Demo sign-in: any valid-looking NIC (9 digits + V/X, or 12 digits) and a password of 10 or more characters.

## Where it differs from the repo's locked choices

Read `CLAUDE.md` before merging any of this into `apps/member-mobile`.

| Topic | Repo (locked) | This prototype (from Figma) |
|---|---|---|
| Fonts | Outfit (English), Noto Sans Tamil (Tamil) | Anek Latin and Anek Tamil, as set in the Figma file |
| Colours | Sage mobile tokens from `@my-people/design-tokens/mobile` | Figma's red, gold and cream, `src/theme/tokens.ts` |
| Shared code | `packages/mobile-ui`, `packages/i18n`, `packages/api-client` | Self-contained (`src/components`, `src/i18n`, `src/data/mock.ts`) |

The owner asked for the Figma design exactly, fonts included. Changing the locked fonts in the live app still
needs their explicit go-ahead, as `CLAUDE.md` says.

## Layout

- `src/app` — routes: welcome, sign-in, tabs (Home, Events, Card, Gallery, Profile), event detail / map / filters /
  RSVP / pass, secure card code, wallet, card progress, gallery album and photo, profile edit, verification,
  activity, settings, privacy, community, support.
- `src/theme/tokens.ts` — Figma colours, radii, type scale, 44 pt touch target.
- `src/components` — `Txt` (switches to Anek Tamil for Tamil text, 1.55× line height), `ui.tsx` (buttons, chips,
  toggles, cards, header with read-aloud button), `MemberCard`, custom `TabBar`, voice guide.
- `src/i18n` — `en.ts` is the source; `ta.ts` is typed against it, so a missing Tamil string fails the build.
- `src/store/app.ts` — Zustand store persisted to AsyncStorage (language, text size, voice guide, low-data mode…).
- `PLAN.md` — the A-to-Z plan and the list of Figma vs BRD differences.

## Before production

- The secure card code is generated on the device for the demo. In production it must be an HMAC-SHA256 token
  issued by `/v1`.
- Replace `src/data/mock.ts` with `@my-people/api-client` calls.
- Figma has no frames yet for A01–A18 and H01–H21. Those screens are not built.
