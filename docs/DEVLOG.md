# Walker Hub dev log

Newest entry at the bottom.

## 2026-11-27 — Day 1: fork, boundary, HUD theme, live Google sync

### What Walker Hub is
A family wall dashboard styled like a Tony Stark / JARVIS lab HUD: holographic
cyan and gold on deep space, arc-reactor motifs, corner brackets, reticles,
completion animations. Runs on a Mac into a TV now, a touchscreen eventually.
North star was the Skylight Calendar, cranked up and personal.

### Key decisions
- **Fork OpenSkyLight, do not reskin it, transplant onto it.** Keep his hard,
  invisible engine (two-way Google Calendar sync, SQLite, IPC, chores/lists) and
  rebuild the entire renderer into our HUD. We own the experience; he owns the
  engine. See OWNERSHIP.md.
- **Runs on the Mac as an Electron app** (no web hosting, no server to rent). The
  Mac is an Intel MacBook Pro (x86_64), so the eventual packaged build targets x64.
- **Animations:** polished 2D / Lottie first, three.js (react-three-fiber) for
  select showpieces later. Motion stack planned: Lenis, GSAP, Framer Motion,
  Lottie, react-three-fiber.
- **wip/voice-timer branch is PARKED** (offline Vosk voice-timer foundation, ~84
  lines, 5 known bugs, not wired to anything). Phase 3 "JARVIS voice" item, not core.

### What was built today
- Forked `lowerygt/OpenSkyLight` to `Unite-Ideas/Walker_Hub`.
- Got it running on the Mac: `npm install` (compiles better-sqlite3), `npm run dev`.
  The deprecation warnings and `npm audit` findings are build-tooling noise; do
  NOT `npm audit fix --force`.
- Added `OWNERSHIP.md` and this `CLAUDE.md`. Added `upstream` remote
  (`lowerygt/OpenSkyLight`) for deliberate pulls.
- **First HUD theme pass** on `feat/hud-ui`: remapped the shared design tokens
  (`src/shared/styles/tokens.css`) to the holographic palette, keeping every
  upstream token name so all component utilities remap with no component edits.
  Swapped Fraunces/Nunito for Orbitron/Rajdhani/Share Tech Mono. Replaced the
  cream paper-grain and morning wash in `src/renderer/src/styles/global.css` with
  HUD scanlines and a cyan/gold targeting grid.
- **Google sync is live.** New Google Cloud project "Walker Family Dashboard",
  Calendar API enabled, Desktop OAuth client, **published to Production** (used
  `uniteideas.com` as the authorized domain to get past the Branding-page wall).
  Connected in the app; real family calendars populate the views. Two-way sync proven.

### State at end of day
- Engine running on the Mac, HUD theme applied, real Google data flowing.
- Family members added: Dad, Mom, Reston, Hudson.
- Branch `feat/hud-ui` holds all our work. `main` tracks upstream.

### Next steps
1. **Global HUD chrome:** animated arc-reactor in the header, corner brackets on
   panels and calendar cells, a subtle reticle-field canvas behind everything.
2. **Tune person colors** (`PERSON_COLORS` in `src/shared/types/index.ts`) to
   glowing neon so event chips glow instead of looking pastel.
3. De-duplicate events that were posted to two calendars (Dogwood money, Picture
   Retakes show twice in the combined view).
4. Showpieces: the **chore board** with completion animations (robot zap, dino
   stomp, repulsor disintegrate, hammer, UFO beam), then custom calendar cells.
5. Later: Lottie/3D animation layer; revisit the parked voice-timer.

### Open thread from earlier today (separate repo)
Two cloud routines were created in `unite-ideas/unite-ops`
(`walker-family-dashboard`, `walker-weekly-briefing`) to replace the failing
WALKER_PERSONAL GitHub Actions jobs with connector-based routines. They are
committed `enabled: false` and NOT yet created in the Claude routines UI, and the
old GitHub Actions jobs are NOT yet retired. Pick that back up from
`unite-ops/playbooks/migrate-a-routine.md`.

## 2026-11-27 — Day 2: HUD chrome, the accent system, the 3D burst, weather, data fixes

Tagged at the end as **v0.1-walker** (first known-good checkpoint).

### Global HUD chrome
- Animated **arc reactor** in the header; intermittent **scan line**, twinkling
  **star particles** with lens-flare, and a **corner reticle** on a single
  overlay canvas (`features/shell/HudChrome.tsx`), all tuned way down and
  reduced-motion aware.
- **Corner brackets** (`@utility hud-frame`, painted on the element's own
  background so `overflow-hidden` never clips them) extended onto the home
  tiles, the week-view columns, and the month-grid cells.

### The accent / effect system (the thing that makes it all match)
- One source of truth: `lib/accent.ts` `chipTreatment(color, style, allDay, seed)`
  → every event/chip surface (month, week, day, agenda, chores) renders through
  it, so the whole app matches. Four styles: **Hologram** (default), **Edge**,
  **Solid**, **Scanline**.
- **Effects are animated and alive:** scanline slowly scans, edge breathes its
  glow, hologram flickers — each chip desynced by a seeded negative
  animation-delay so the wall shimmers organically instead of in lockstep.
  Keyframes in `global.css`, honored against reduced-motion.
- Colors stay the engine's (person first, calendar fallback); the *effect* is
  ours, stored renderer-side in `stores/accentStore.ts` (localStorage, keyed by
  calendar id) with a global default + per-calendar overrides. Boundary-safe.
- Settings → Calendars: a **Default event style** picker plus a per-calendar
  effect override with live preview; HUD-themed color palette for calendars.
  Settings → Family: neon `PERSON_ACCENTS` palette.

### The showpiece: 3D chore-completion burst
- `features/effects/BurstStage.tsx` — ONE shared full-screen WebGL overlay
  (three.js, added as a renderer dependency). Checking off a chore detonates a
  pooled GPU particle system (~200 additive glowing particles, motion integrated
  in a vertex shader), an expanding shockwave ring, and a core flash, in the
  kid's color, fired from the checkbox via a tiny pub/sub (`lib/burst.ts`).
- Idles when nothing fires; coordinate space is 1 unit == 1px on the z=0 plane
  so a burst drops onto clientX/clientY. Honors reduced-motion; no-ops without
  WebGL. **Lesson:** StrictMode remounts the effect in dev — three must create
  its own canvas each mount (reusing one canvas's context renders nothing on the
  second pass).

### Weather
- Engine: Open-Meteo `forecast_days` 5 → 7 (the one deliberate patch to his
  engine; logged in OWNERSHIP.md). Header shows the whole week inline; popup and
  tile show all 7.
- `lib/weatherQuips.ts` — sci-fi / Avengers condition one-liners ("Thermal layers
  advised", "Solar output maxed, shades on"), priority-ranked, seeded per day.

### Calendar data fixes (`features/calendar/useCalendarData.ts`)
- **Duplicate collapse:** cross-posted events (same title + local day + all-day,
  spanning ≥2 calendars) collapse to one chip, people merged.
- **Person inference:** synced events carry the person only as a `[name]` title
  tag, not a real link, so the header person filters did nothing. Infer people
  from the tag when an occurrence has none — display-only — so filters, person
  colors, and dots all work. Real fix belongs upstream in the dashboard routine.

### Ops / workflow
- Stopped tracking `package-lock.json` (it churned across npm versions and kept
  blocking `git pull` on the dev Mac). Deps travel via package.json + npm install.
- `feat/hud-ui` is the living product branch (what runs on the Mac). `main` stays
  the clean upstream mirror. No PR needed (solo repo).

### Next steps
1. **Bigger completion animations** (Sean wants wild, beyond the burst): the card
   physically explodes, UFO abduction, a mech/dino does the deed, black-hole
   suck, shatter-to-shards. See the "Animation roadmap" thinking — these want a
   proper per-chore 3D stage that can grab the card's screen rect, render a 3D
   object over it, and hand back. Consider per-person or per-chore signature moves.
2. **unite-ops routines migration** (the still-failing GitHub Actions). Fold in
   the real fix for person assignment while there.
3. Polish: strip `[name]` tags from titles now that color/dots carry the person;
   extend brackets/effects to more panels.
