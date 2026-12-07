# Angle Lock — Junie guidelines

A 90-second booth mini-game for the Cloud9 x JetBrains Sky's The Limit 2026 hackathon, Category 3 (Event Mini Game). Official, unofficial fan-made prototype.

## Hard constraints (do not violate)

- **No Riot Games names, art, maps, agents, guns, or callouts.** The site is an original courtyard ("Halcyon Yard"). Angles are ARCH, CRATE, SPIRE, PIPE, DOCK. If you add a second map, invent new original names and geometry.
- **No official Cloud9 or JetBrains logos or wordmarks in the game, video, or screenshots** until organizers confirm we may use them. "Thematic inspiration" (cyan/navy palette) is fine.
- **No GRID data** in this project unless a later pass explicitly adds it, and then never commit `.zst` / `.jsonl` feeds.
- Do not introduce runtime dependencies unless they are clearly justified. The game is Vite + TypeScript + Canvas 2D with one bundled font (Rajdhani). Sounds are synthesized in `src/audio.ts`.
- Keep the booth loop intact: attract → countdown → ~90s play → results → 3-char tag → leaderboard → play again / auto-reset.
- The second-screen board (`/#/tv`) must stay **offline**: `localStorage` + `BroadcastChannel` + `storage` events only. No network calls.
- Submission language is English. GitHub repo will be public with an MIT `LICENSE` at the root (GitHub must auto-detect it).
- Do not `git push`, do not publish to GitHub Pages/itch, and do not edit the Devpost submission unless the owner explicitly asks.

## Layout

- `src/engine.ts` — pure game logic and `TUNING`. **Unit-test any change** in `tests/engine.test.ts` and keep the human-sim bands in `tests/playtest.test.ts` green. Do not scatter magic numbers; put them in `TUNING`.
- `src/angles.ts` — logical 1600×900 geometry for the current map. A second map should be a second exported layout consumed by a thin map selector, not a fork of the engine.
- `src/render.ts` — canvas scene, HUD, prerendered static layers.
- `src/screens.ts` — attract, countdown, results, leaderboard, staff menu.
- `src/app.ts` — state machine, input (mouse / touch hold-to-aim lift-to-fire / keys), idle auto-reset, hidden-tab pause, kiosk fullscreen, wake lock, staff menu.
- `src/storage.ts` — scores, live state, CSV export, quota eviction.
- `src/tv.ts` — second-screen DOM board.
- `src/config.ts` — URL params (`round`, `countdown`, `idle`, `resultIdle`, `boardIdle`, `seed`, `debug`, `kiosk`).
- `scripts/e2e.mjs` — Playwright-core + system Chrome against the production build. Update it when you change the loop. Run `npm run build && npm run e2e`. `FULL=1` plays a real 90s round.
- `.idea/` is committed as WebStorm evidence (except user-specific files listed in `.idea/.gitignore`). `.junie/` and `.air/` should also be committed when they appear. Never commit API keys, tokens, or JetBrains license codes.

## How to work

- Prefer small, reviewable diffs. After logic changes: `npx vitest run`. After loop/UI changes: `npm run build && npm run e2e`.
- Typecheck with `npx tsc --noEmit` (already part of `npm run build`).
- 2-space indent, single quotes, no trailing commas forced, TypeScript strict.
- Debug hook (`?debug=1`): `window.__al.snapshot()` and `window.__al.setPaused(boolean)` — do not ship behaviour that only works with debug, except these hooks.
- Hidden-tab behaviour: `document.visibilitychange` pauses the sim and freezes the idle clock. Do not count `window.blur` (a second monitor board must not pause the cabinet).
- Auto-fullscreen only when `?kiosk=1` (or the staff menu / F key). Do not request fullscreen on ordinary page load.
- When adding callouts or voice, they must be original (synthesized or our own recordings). Web Speech is not reliable offline; prefer pre-generated clips or the existing WebAudio synth.
- Keep `AI_SHOWCASE.md` honest: log what you (Junie / Air) actually did, and what the human corrected. Do not invent sessions.

## Difficulty intent (from the playtest harness)

Title thresholds: Rookie; Contender 3k; Sharpshooter 10k; Oracle 22k; Legend 40k.

A noisy "casual" 90s sim should land Contender, "average" Sharpshooter, "skilled" Oracle (Legend rare), "pro" Legend. A perfect ~180–220 ms bot may sit in the mid-40k range. If you retune `TUNING`, re-run `tests/playtest.test.ts` with `--silent=false` and keep those bands.

## Evidence for the hackathon

Use this project in WebStorm 2026.3+ (Air is bundled). Run agent work through JetBrains Air and/or Junie CLI (`junie` in the project root, after the owner signs in). Commit `.idea`, `.junie`, `.air` without secrets.
