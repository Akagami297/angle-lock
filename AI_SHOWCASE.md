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

## Phase 3 - Junie CLI sessions (2026-12-08, WIB)

Junie CLI 26.11.4 (build 4231.3) was signed in on the box at 22:05 WIB by the owner (Google sign-in to the JetBrains AI account, done by the owner in the browser). Auth was confirmed with a trivial "reply READY" task. From here, Junie was the **primary implementer**; Grok Bot wrote the prompts, reviewed, verified, and committed. Every prompt and the full (ANSI-stripped) Junie transcript are in `docs/junie-sessions/`.

Junie's own edits to this file in sessions 1 and 2 said "no human corrections are recorded"; the entries below replace those with what actually happened, including the review step.

### Session 1 - Night Quay (about 22:06-22:18 WIB)

- **Prompt:** [`docs/junie-sessions/01-night-quay.prompt.md`](docs/junie-sessions/01-night-quay.prompt.md) - implement map 2 per `docs/MAP2.md`, map registry, seed/URL/staff selection, map name on HUD, unit + e2e tests, no commits.
- **What Junie produced:** `src/maps.ts` (map registry, `selectMap(seed, pin)`), Night Quay geometry in `src/angles.ts` (LAMP, CRATEWALK, HOIST, GANGWAY, STERN), procedural quay art in `src/render.ts` (indigo sky, corrugated warehouse, crane, hanging lamps, water strip, pier boards, bollards, rope), `?map=yard|quay`, attract MAP button + STAFF map cycle (RANDOM / YARD / QUAY), HUD "NIGHT QUAY" label, map id in `__al.snapshot()`, `tests/maps.test.ts`, extended engine/playtest tests (both maps), and e2e rounds pinned to quay. It ran tsc, vitest (32 tests) and the full e2e itself, using two sub-agents (map-tests, quay-e2e).
- **Grok Bot review:** independently re-ran tsc, 32/32 unit tests, and the full e2e (all green) and screenshotted the quay round. Found two issues, did **not** hand-patch them, and fed them back to Junie as part of session 2: (1) the in-round banner drew "HOLD" overlapping long labels like GANGWAY; (2) with MAP: QUAY pinned, the attract demo still showed the yard.
- Commit: `629e941`.

### Session 2 - voice callouts + review fixes (about 22:20-22:31 WIB)

- **Prompt:** [`docs/junie-sessions/02-voice-callouts.prompt.md`](docs/junie-sessions/02-voice-callouts.prompt.md) - Web Speech callouts with a separate voice toggle and kiosk-safe rules, plus the two review fixes above, with unit + e2e tests.
- **What Junie produced:** `src/voice.ts` (speechSynthesis wrapper: cancels before each call, rate 1.15, prefers an English voice, silent no-op when unsupported), wiring in `src/app.ts` (gesture unlock, speaks only in play including the first rep, cancels on round end / attract / hidden tab, global mute M silences voice), `V` key and STAFF "VOICE" toggle, `localStorage` preference `anglelock.v1.voice`, `?voice=0`, voice state in `__al.snapshot()`, `tests/voice.test.ts`, e2e with an injected fake speechSynthesis (spoken labels match called angles, toggles, mute, `?voice=0`), the banner layout fix, and pinned-map attract demo. It reported 43 unit tests and full e2e green.
- **Grok Bot review:** re-ran tsc, 43/43 unit tests and the full e2e (54 PASS checks, 0 FAIL), and checked screenshots: "HOLD  CRATEWALK" no longer overlaps, and the pinned attract shows Night Quay. No manual code changes were needed in this session. Real speech output on physical speakers has not been heard yet (headless tests use a fake synth).

