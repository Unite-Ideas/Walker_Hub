# Walker Hub

A Tony Stark / JARVIS style family wall dashboard for the Walker family (Sean,
Jen/Mom, Reston, Hudson). It runs on a Mac plugged into a TV now, a touchscreen
later. Built by forking **OpenSkyLight** (MIT, by lowerygt) and rebuilding the
entire UI into a holographic HUD while keeping its proven engine.

## Read first
- **OWNERSHIP.md** — the line between his code (the engine) and ours (the
  experience), and how we pull his updates without surprise breakage. Non-negotiable.
- **docs/DEVLOG.md** — dated log of what was built and what is next.

## What is whose (short version)
- **His engine (keep near-pristine, pull upstream deliberately):** `src/main/**`,
  `src/shared/ipc/**`, `src/shared/types/**`.
- **Ours (change freely):** `src/renderer/**`, `src/companion/**`, the design
  tokens in `src/shared/styles/**`.
- **The IPC seam:** `src/renderer/src/api/client.ts` (`ipcInvoke`). All renderer
  to engine traffic funnels through it.

## Dev (on Sean's Intel MacBook Pro, x86_64)
```
npm install
npm run dev            # windowed, hot reload
npm run dev -- --kiosk # fullscreen wall mode
npm run typecheck
```
Node 20+ (using 22). Mac build target is x64. Current work branch: **feat/hud-ui**.

## Hard rules
- **Never run `npm audit fix --force`.** It yanks his pinned Electron/builder/
  vitest/drizzle/zod to new majors and breaks the build. Dependency bumps come
  from upstream, pulled and tested on purpose.
- **No em dashes** in anything written for Sean (commas, colons, parentheses).
- Reskin via tokens (`src/shared/styles/tokens.css`), not by editing components.
- Work on `feat/hud-ui`; keep his engine files close to upstream.

## Google sync
Two-way Google Calendar sync via a Desktop OAuth client in the Google Cloud
project **"Walker Family Dashboard"** (personal account), **published to
Production** so tokens do not expire. Connected in app Settings to Calendars.
