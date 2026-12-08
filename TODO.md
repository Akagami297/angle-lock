# TODO / next passes

## !! JetBrains tool usage (hackathon requirement - do this first)

The first prototype (commit `Initial playable prototype`) was generated **before any JetBrains tool was available** (codes had not arrived). The hackathon requires the project be built/significantly updated *with* a JetBrains tool, and judges look for evidence. So:

- [x] Install WebStorm 2026.3.0.1 (Air plugin bundled), Junie CLI 26.11.4, and Toolbox 3.10 on the Linux box (2026-12-08). Sign-in steps: [docs/JETBRAINS.md](docs/JETBRAINS.md). **Not signed in yet** — the owner must log in on the box desktop. After that, all subsequent feature work goes through WebStorm / Air / Junie.
- [x] Commit shared `.idea/` (run configs for dev/test/e2e/build/preview, project code style) and `.junie/guidelines.md` so Junie is ready once licensed.
- [x] Owner signed in (WebStorm All Products Pack, AI Ultimate, Junie CLI on 2026-12-08). Night Quay and voice callouts were built in Junie CLI sessions 1-2 (see `docs/junie-sessions/`).
- [ ] Commit the evidence folders when they appear: `.idea/`, `.junie/`, `.air/` (they are deliberately **not** git-ignored). Check nothing sensitive is inside before committing (API keys, tokens).
- [ ] Keep `AI_SHOWCASE.md` updated as we go (what the agent did, what we corrected, screenshots of Air/Junie sessions). Use real sessions, don't backfill fiction.
- [ ] README/Devpost write-up: a "JetBrains tools used and what each did" section (WebStorm = ..., Air = ..., Junie = ...).
- [ ] Record a 20-30 s vertical process clip of an Air session for the AI-workflow bonus.

## Product - next pass (proposed)

1. **Playtest + tune**: [x] noisy human-sim harness (`tests/playtest.test.ts`) used to retune windows, ally rate, speed bonus (full at 250 ms) and title thresholds (Contender 3k / Sharpshooter 10k / Oracle 22k / Legend 40k). Still need 5–10 real humans on a physical booth (and a real speaker) before lock. First 10 seconds still need a live-eye check.
2. **Callout channel**: [x] Web Speech voice callouts (Junie session 2), V / STAFF toggle, `?voice=0`. Still to hear on real booth speakers. Original note: add an optional spoken/synth voice callout (`WebSpeech` is not reliable offline - maybe pre-generated original clips) so players can look at the screen less and "listen" for real.
3. **More variety, same loop**: [x] Night Quay built (Junie session 1). Plan was — see [docs/MAP2.md](docs/MAP2.md) ("Night Quay", five original angles). Implement in the first Junie/Air session after sign-in. Double-peek / mid-call fake-out is a later pass on top of a stable two-map loop.
4. **Booth hardening**: [x] screen wake lock during a round; [x] `?kiosk=1` auto-fullscreen on first Play; [x] `visibilitychange` pause (clock + idle, no blur pause so a second monitor is safe); [x] `localStorage` quota eviction; [x] on-screen **STAFF** menu (fullscreen / mute / export CSV / clear, two-step confirm). Input: ignore extra pointers, no fire on `pointerleave`/`pointercancel`. Still to do: 30-minute soak test on the real cabinet.
5. **Daily champion banner**: [x] `TO BEAT TODAY` on attract. Optional in-round target line still open.
6. **Accessibility**: colour-blind-safe enemy/ally cue (shape already differs: chevron badge), reduce-motion toggle, larger touch targets.
7. **Packaging**: GitHub Pages / Cloudflare Pages demo URL (static `dist/`), itch.io HTML5 build, Electron-less offline zip for the booth laptop.
8. **Submission assets**: <=3 min YouTube demo (attract -> round -> results -> board -> second screen -> reset -> JetBrains/Air footage), methodology write-up, Devpost text, bonus case-study link.

## Known gaps in the prototype

- No real-human playtest data yet; difficulty/score thresholds are estimates (title thresholds retuned after a full 90 s bot run).
- Audio is synthesized and untuned; never heard on real speakers.
- Touch path is tested through synthetic CDP touch events only (no physical touchscreen).
- Second screen must share the browser profile/origin with the game (localStorage + BroadcastChannel). Two different machines would need a tiny local sync server (not built).
- Leaderboard has no export/backup; `Shift+Delete` on the board clears everything on that device.
- Only one map; art is procedural canvas, not final assets.
- No GRID data used (optional for this category).
