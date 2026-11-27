# Ownership and the upstream boundary

Walker Hub is our product, built on the OpenSkyLight engine (MIT, by lowerygt).
This file is the line between his code, ours, and how we take his updates without
surprise breakage.

## The three zones

- **Upstream (his): the engine.** `src/main/**` (Google Calendar sync, SQLite
  database, kiosk, auto-update) and the contract in `src/shared/ipc/**` and
  `src/shared/types/**`. We keep these as close to upstream as possible and
  change them rarely, on purpose. Treat as vendored.
- **Ours: the experience.** `src/renderer/**` and `src/companion/**` (the UI),
  plus the design tokens in `src/shared/styles/**` and any new folders we add.
  This is where Walker Hub's identity lives. Change freely.
- **The seam (ours, the one bridge to his):** `src/renderer/src/api/client.ts`.
  Every renderer call into his engine funnels through its one `ipcInvoke`
  function (push events through `window.osl.on` in `api/hooks.ts`). If his IPC
  contract changes, this is where it surfaces, and `npm run typecheck` points
  right at it.

## Taking his updates (opt-in, never automatic)

Upstream is a git remote. We pull deliberately, never on a schedule.

```
git remote add upstream https://github.com/lowerygt/OpenSkyLight.git   # once per clone
git fetch upstream
git log --oneline main..upstream/main      # review exactly what he changed
git merge upstream/main                      # on a branch, then test
npm run typecheck                            # tripwire: fails loudly if his API moved under us
npm test
```

Because our changes live in the renderer he rarely touches, his engine updates
usually merge clean. Where they do conflict, git shows the exact line, so a break
is always located, never a mystery.

## Our patches to his engine (keep this list short)

Deliberate edits inside his zone. If upstream touches the same line, expect a
conflict here, and that is the point: these are the only places a pull can bite.

- `src/main/services/weatherService.ts` — Open-Meteo `forecast_days=5` → `7`,
  so the header and weather tile can show a full week.

## Rules

- **Never run `npm audit fix --force`.** It yanks his pinned Electron, electron-builder,
  vitest, drizzle, and zod to new major versions and breaks the build. Dependency
  bumps (especially Electron) come from upstream, pulled and tested deliberately.
- Our UI talks to the engine **only through the adapter seam**, never by reaching
  into `src/main` internals.
- Our commits carry our own messages and footer. His history stays his. `git blame`
  always shows who wrote what line.
