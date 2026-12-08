# AI workflow story (draft log)

This file will back the "Best AI-Powered Workflow Story" bonus. It is an honest running log, not marketing.

## Phase 0 - first prototype (before JetBrains tools)

*Date: 2026-12-06 (WIB).* The owner chose the concept (Angle Lock, Category 3) after reading the official rules with an AI assistant ("Grok Bot"). The assistant then generated the first playable prototype in one session: engine + scoring (with unit tests), canvas renderer, booth screens, offline leaderboard, second-screen board, and a headless-browser end-to-end test that plays a real round.

This phase did **not** use any JetBrains tool - JetBrains trial codes had not arrived yet. It is recorded here so the story stays truthful; everything after this point is meant to go through WebStorm / JetBrains Air / Junie (see `TODO.md`).

What the AI did well: scaffolding quickly, writing the engine with deterministic seeds so it is testable, and building a bot-driven e2e that found real issues (backgrounded-tab throttling, layout overflow on the second screen, text collisions on the attract screen, score thresholds that did not match a full 90 s round).

What needed human judgement (to be filled in as the owner playtests): difficulty feel, whether the first ten seconds read without words, art direction.

## Phase 1 - tools installed, license not yet on this box (2026-12-08, WIB)

*Tool used: none of WebStorm / Air / Junie were licensed yet.* The All Products Pack + AI Ultimate codes arrived in the owner's Gmail and they redeemed them on their own JetBrains Account. The codes were **never read, pasted, or stored** on this box or in this repo.

What was installed on the Linux work box (official downloads, checksums verified):

- WebStorm 2026.3.0.1 (build WS-263.7307.348), which **bundles the Air in IDEs plugin**
- Junie CLI 26.11.4 (build 4231.3) via `https://junie.jetbrains.com/install.sh`
- JetBrains Toolbox 3.10.0.90010 (extracted, not launched — first launch is a GUI login)

There is no headless license flow. Sign-in is a **browser login** to the same JetBrains Account. Exact steps for the owner on this box's desktop (`DISPLAY=:8`) are in [docs/JETBRAINS.md](docs/JETBRAINS.md). Nobody attempted that login from the assistant.

Because Air and Junie cannot run until that sign-in, this product pass was done **without** those agents, so the `.air/` folder does not exist yet and there are no Junie session logs to commit. Shared WebStorm project files (`.idea/` run configurations and code style) and `.junie/guidelines.md` were written by hand so the project is ready the moment the owner signs in. That is configuration, not an AI session, and is not claimed as "built with Junie".

Product work in this pass (still the same Grok Bot assistant, not Junie/Air):

- Human-sim playtest harness (`tests/playtest.test.ts`) across casual / average / skilled / pro profiles. Used it to retune call/peek windows, a slower ramp, fewer early allies, a more human speed-bonus curve (full at 250 ms), and title thresholds (Contender 3k, Sharpshooter 10k, Oracle 22k, Legend 40k).
- Booth hardening: hidden-tab pause (clock + idle), `?kiosk=1` fullscreen on first Play, screen wake lock, STAFF menu (export CSV, clear with confirm, mute, fullscreen), multi-pointer ignore, no fire on pointer cancel/leave, localStorage quota eviction, daily-champion banner on attract.
- Concrete second-map plan: [docs/MAP2.md](docs/MAP2.md) ("Night Quay").
- Unit tests and the Playwright e2e (including staff menu + pause) kept green.

What still needs JetBrains-tool sessions once the owner signs in: voice callouts, implementing Night Quay, a 20–30 s Air process clip, demo deploy, the ≤3 min video, and the Devpost write-up.

## Phase 2 - licenses active, Junie CLI auth pending (2026-12-08 evening, WIB)

- The owner signed in to their JetBrains Account on the box (they typed their own password). WebStorm 2026.3 activated with All Products Pack; JetBrains AI Ultimate activated; Junie available inside WebStorm through the bundled AIR plugin.
- Tried to make **Junie CLI** usable headlessly for scripted sessions. It does not pick up the IDE/AIR login: a non-interactive run reports "Cannot find authorization". Its interactive login prints a `junie.jetbrains.com/cli-auth` URL that has to be approved in a browser on this box. That step is waiting on the owner.
- Because of that, **no Junie session has produced code yet**. Night Quay (map 2) and voice callouts are deliberately *not* implemented in this pass, so they can be built in real, logged Junie sessions instead of being backfilled.
- Infrastructure done by Grok Bot with the owner's go-ahead: public repo, GitHub Actions workflow (tests + Vite build with `VITE_BASE=/angle-lock/`) and GitHub Pages demo.

## Phase 3 - Night Quay (2026-12-08)

- Junie implemented the planned Night Quay layout, map selection, procedural art, and shared-engine integration, with unit and browser coverage. The owner supplied the map plan and project constraints; no human corrections are recorded in this session.
