Add spoken voice callouts to Angle Lock, following .junie/guidelines.md, plus two review fixes from the Night Quay pass.

Voice callouts:
- New module src/voice.ts wrapping the Web Speech API (window.speechSynthesis + SpeechSynthesisUtterance). When a rep's 'call' event fires during play, speak the angle label (e.g. "Gangway", "Hoist", "Arch"), short and fast (rate ~1.15). Cancel any queued utterance before speaking so calls never lag behind the round. Optionally say "Go" on countdown end.
- Prefer an English voice when available (voices may load async via 'voiceschanged'); fall back to the default voice. Never throw if speechSynthesis is missing (old kiosk browsers, tests in node): the game must keep working silently, with the existing synthesized SFX unchanged.
- Kiosk-safe: only speak after the first user gesture (same unlock path as Sfx), never speak in attract/demo mode, cancel speech on hidden tab (visibilitychange pause), on returning to attract, and on round end. Do not speak while the tab is hidden.
- Mute: a separate voice toggle. Key V toggles voice (outside the results tag-entry screen, same pattern as M for sound); a "VOICE ON/OFF" item in the STAFF menu; global sound mute (M) also silences voice. Persist the voice preference in localStorage (key anglelock.v1.voice), default ON. URL param ?voice=0 forces it off.
- Expose voice state in window.__al.snapshot() (enabled, supported, last spoken text) for tests.

Review fixes from Night Quay:
1. The in-round callout banner draws "HOLD" overlapping long labels like "GANGWAY" / "CRATEWALK". Lay the banner out so HOLD and the label never overlap (measure text or widen the pill).
2. When a map is pinned (MAP: QUAY on attract or ?map=quay), the attract demo scene should show the pinned map instead of a random one.

Tests:
- Unit tests for src/voice.ts with a fake speechSynthesis (speaks the label, cancels before speaking, respects mute / disabled / unsupported, ?voice=0, persistence).
- Extend scripts/e2e.mjs: inject a fake speechSynthesis via page.addInitScript, play a short round, assert the spoken labels match the called angles, that V toggles voice off (nothing spoken after), that attract mode speaks nothing, and that the banner fix holds on quay if testable.
- Run `npx tsc --noEmit`, `npx vitest run`, and `npm run build && npm run e2e`; all must pass. Update README (controls, URL options, staff menu) briefly.
- Do not git commit, push, or deploy. Do not touch .github/.
