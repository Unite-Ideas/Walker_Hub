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
