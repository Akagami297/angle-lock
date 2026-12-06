# TODO / next passes

## !! JetBrains tool usage (hackathon requirement - do this first)

The first prototype (commit `Initial playable prototype`) was generated **before any JetBrains tool was available** (codes had not arrived). The hackathon requires the project be built/significantly updated *with* a JetBrains tool, and judges look for evidence. So:

- [ ] **All subsequent work goes through JetBrains tools** - open this repo in **WebStorm** (2026.3+ has Air bundled), run agent sessions through **JetBrains Air** (with **Junie** or another agent), and/or run **Junie CLI**. Do not do further feature work outside them.
- [ ] Commit the evidence folders when they appear: `.idea/`, `.junie/`, `.air/` (they are deliberately **not** git-ignored). Check nothing sensitive is inside before committing (API keys, tokens).
- [ ] Keep `AI_SHOWCASE.md` updated as we go (what the agent did, what we corrected, screenshots of Air/Junie sessions). Use real sessions, don't backfill fiction.
- [ ] README/Devpost write-up: a "JetBrains tools used and what each did" section (WebStorm = ..., Air = ..., Junie = ...).
- [ ] Record a 20-30 s vertical process clip of an Air session for the AI-workflow bonus.

## Product - next pass (proposed)

1. **Playtest + tune** (biggest value): get 5-10 real humans through it. Check reaction scale (a robot with 220 ms reaction scores ~44k, a human should land in Contender..Oracle), ally frequency, ramp speed, "is the first 10 seconds obvious without words?".
2. **Callout channel**: add an optional spoken/synth voice callout (`WebSpeech` is not reliable offline - maybe pre-generated original clips) so players can look at the screen less and "listen" for real.
3. **More variety, same loop**: second map layout ("Halcyon Yard" is one of 2-3), occasional double-peek, a fake-out where the callout changes mid-call.
4. **Booth hardening**: wake-lock, auto fullscreen on first touch, visibility/blur pause, 30-minute soak test, `localStorage` quota guard, on-screen staff menu (clear board / export CSV) instead of key chords.
5. **Daily champion banner** on attract + "beat the day's best" target line.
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
