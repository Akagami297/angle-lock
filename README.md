# Angle Lock

**Hold the call. Crack the peek.** A 90-second booth mini-game that trains a real competitive-shooter skill: *pre-aiming a called angle* and waiting for the peek instead of panic-clicking.

Built for the **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026**, Category 3 (Event Mini Game).
Unofficial fan-made prototype. All art, names, layout and sounds are original; there is no Riot, Cloud9 or JetBrains content in this repo, and no GRID data is used.

**Play it:** https://akagami297.github.io/angle-lock/  ·  second screen: https://akagami297.github.io/angle-lock/#/tv  ·  booth mode: https://akagami297.github.io/angle-lock/?kiosk=1

**Repo:** https://github.com/Akagami297/angle-lock

![attract](screens/01-attract.png)

## How it plays (no tutorial needed)

1. **LISTEN** - a callout names one of five angles on an original map. Halcyon Yard: `ARCH`, `CRATE`, `SPIRE`, `PIPE`, `DOCK`; Night Quay: `LAMP`, `CRATEWALK`, `HOIST`, `GANGWAY`, `STERN`. The sign lights up.
2. **LOCK** - park your crosshair on the glowing mark. Hold it for 0.2 s to get `LOCKED`.
3. **FIRE** - a figure peeks. Click its head the instant it shows. Pre-aiming + speed = big points.

Traps keep the callout meaningful: shooting before the peek is `TOO EARLY`, shooting a green **ally** that crosses another angle is `FRIENDLY FIRE`, and a miss resets your streak. Streaks raise the multiplier up to x5. The marker fades as the round ramps up and windows shrink, so rounds start friendly and end sweaty.

Controls: **mouse / pen** - move to aim, click to fire. **Touch** - hold a finger to aim, *lift to fire* ("hold the angle, release on the peek"). Space/Enter also fire.

**V** toggles spoken callouts; **M** mutes all sound, including voice. Voice is on by default and its preference is saved on this device. Speech needs a browser voice and may be unavailable offline; visual callouts and synthesized sound effects still work.

## Booth loop

attract (self-playing demo + today's top 5 + a *TO BEAT TODAY* banner) -> 3-2-1 -> 90 s round -> results (title, points, headshots, pre-aims, avg reaction, best streak) -> 3-character tag entry (physical keyboard **or** on-screen keys) -> leaderboard -> *Play again* / auto-reset.

Auto-reset rules (all configurable, see below): walk away mid-round for 20 s -> back to attract; results screen untouched for 25 s -> back to attract (the score is auto-saved as `---` only if it makes today's top 10); leaderboard untouched for 12 s -> attract. `Esc` is a staff "reset now". Hiding the tab (or the cabinet monitor sleeping) **pauses** the clock and the idle timer so a backgrounded game does not expire. A `STAFF` button on attract (also `Shift+S` / backtick off-round) opens an on-screen menu: fullscreen, sound mute, voice toggle, export CSV, clear scores, and map selection. The attract map button also cycles random / Yard / Quay. Add `?kiosk=1` to request fullscreen on the first Play gesture. The cabinet also tries to take a screen wake lock during a round.

## Second screen (offline)

Open **`/#/tv`** in a second window/monitor of the **same browser profile** as the game. It shows Today's Top 10, All-Time Top 10, and a live "NOW PLAYING" panel with score / time / streak. It needs no network: the game writes scores to `localStorage` and notifies the board through `BroadcastChannel` + `storage` events (with a slow poll as a fallback). `F` toggles fullscreen on either window. Staff can wipe the board with `Shift+Delete` on the board window (asks to confirm).

![second screen](screens/06-second-screen-board.png)

## Run it

```bash
npm install
npm run dev            # http://localhost:5173  (and /#/tv for the board)
npm run build          # type-check + production build into dist/
npm run preview        # serve dist/ on :4173
npm test               # unit tests for the scoring engine (vitest)
npm run e2e            # headless Chrome plays a real round (needs `npm run build` first)
FULL=1 npm run e2e     # same, with the full 90 s round
```

The e2e script uses `playwright-core` with the system Chrome (`CHROME_PATH=/path/to/chrome` to override), serves the production build, plays with a real mouse (and touch via CDP), and asserts: round timer, score, headshots, pre-aim detection, early-shot penalty, keyboard + on-screen tag entry, localStorage persistence, second-screen sync, walk-away/idle resets, and zero console errors. It refreshes the screenshots in `screens/`.

### Live demo (GitHub Pages)

Every push to `main` runs `.github/workflows/pages.yml`: `npm ci`, unit tests, then `vite build` with `VITE_BASE=/angle-lock/`, and deploys `dist/` to https://akagami297.github.io/angle-lock/. Local builds keep a relative base (`./`) so `dist/` also works from any folder on a booth laptop.

### Kiosk tips

- Launch Chrome in kiosk mode on the cabinet: `chrome --kiosk --autoplay-policy=no-user-gesture-required http://localhost:4173/` and the board on the other monitor: `chrome --kiosk http://localhost:4173/#/tv` (same profile).
- Everything is static files. Serve `dist/` with any static server, or open it from a tiny local server on the booth laptop. No Wi-Fi required.

### URL options

| param | default | meaning |
|---|---|---|
| `round` | 90 | round length in seconds |
| `countdown` | 3 | pre-round countdown seconds |
| `idle` | 20 | walk-away seconds during a round |
| `resultIdle` | 25 | seconds on results before auto-reset |
| `boardIdle` | 12 | seconds on the leaderboard before auto-reset |
| `seed` | random | fixed seed for a repeatable map and sequence of calls |
| `map` | random | pin `yard` or `quay` (the attract or staff map selector can change it) |
| `voice` | on | `voice=0` forces spoken callouts off for this page |
| `debug` | off | exposes `window.__al.snapshot()` and `window.__al.setPaused()` (used by the e2e test) |
| `kiosk` | off | request fullscreen on the first Play gesture |

## Project layout

```
src/engine.ts    pure game logic: calls, peeks, allies, scoring, tuning knobs (unit tested)
src/angles.ts    both five-angle layouts: geometry, head spots, hit radii
src/maps.ts      map registry and deterministic selection
src/render.ts    map-specific canvas scenes, HUD, crosshair (static layers pre-rendered per resize)
src/screens.ts   attract / countdown / results / leaderboard / staff menu
src/app.ts       state machine, input (mouse/touch/keys), auto-reset, hidden-tab pause, kiosk, staff menu
src/storage.ts   localStorage scores + BroadcastChannel/storage sync, CSV export, quota eviction
src/tv.ts        second-screen board (DOM)
src/audio.ts     synthesized WebAudio sounds (nothing sampled)
src/voice.ts     gesture-gated browser speech for callouts
tests/           vitest unit tests
scripts/e2e.mjs  headless-browser end-to-end test
```

Stack: Vite + TypeScript + Canvas 2D, ~45 kB of JS, one bundled font (Rajdhani, OFL). Zero runtime dependencies.

## Scoring

Headshot = 100 + up to 100 speed bonus (full at <=250 ms, zero at 700 ms) + 50 if you were already pre-aimed when the peek started, all times the streak multiplier (x1..x5, +1 per 3 headshots). Body hit = 40 and resets the streak. Miss -25, too early -40, friendly fire -150. Early windows are slightly more generous and the ramp is slower than the first prototype, so a first-time booth player has a readable first half. Ranks: Rookie, Contender (3k), Sharpshooter (10k), Oracle (22k), Legend (40k). A noisy human-sim playtest (`tests/playtest.test.ts`) keeps casual players in Contender, average in Sharpshooter, skilled in Oracle, and very sharp players in Legend. All numbers live in `TUNING` in `src/engine.ts`.

## Status

Playable booth prototype with two original maps, playtest tuning and cabinet hardening. The second-map design is in [docs/MAP2.md](docs/MAP2.md). See [TODO.md](TODO.md) and [AI_SHOWCASE.md](AI_SHOWCASE.md) for the honest tool-usage log.

## License

MIT - see [LICENSE](LICENSE).
