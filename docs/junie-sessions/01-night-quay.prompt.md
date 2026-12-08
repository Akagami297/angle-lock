Implement the second map "Night Quay" exactly as planned in docs/MAP2.md, following .junie/guidelines.md.

Requirements:
- Refactor the hardcoded ANGLES into a map registry (e.g. src/maps.ts) with two maps: the existing "yard" (Halcyon Yard: ARCH, CRATE, SPIRE, PIPE, DOCK, unchanged geometry) and the new "quay" (Night Quay: LAMP, CRATEWALK, HOIST, GANGWAY, STERN) using the placements, shapes and colours in docs/MAP2.md. All names and art must be original; no Riot/Valorant names, maps or callouts, no official logos.
- Round should take the active map's angles (keep Round deterministic per seed). The engine stays one engine.
- Render Night Quay's own procedural static layers (indigo sky, warehouse/crane, pier boards, bollards, simple water strip) next to the existing yard painting, selected by map id. Keep the prerendered-layer approach.
- Map selection: random per round by default (derive from seed so a fixed ?seed= is reproducible), plus a URL param ?map=yard|quay to pin it, and a pin option in the existing STAFF menu (cycle RANDOM / YARD / QUAY). The attract demo may use either map.
- Show the map name as flavour on the HUD or results (e.g. "NIGHT QUAY"), no scoring change. The TV board must keep working offline.
- Tests: unit tests that both maps have 5 unique original angle ids/labels, that ?map pinning / seed selection is deterministic, and that a perfect-bot round scores on the quay map. Extend scripts/e2e.mjs with a short round pinned to quay (?map=quay) that verifies the snapshot reports map 'quay' and headshots land; expose the map id in window.__al.snapshot().
- Run `npx tsc --noEmit`, `npx vitest run`, and `npm run build && npm run e2e` and make them pass. Update README (URL options table, layout) briefly.
- Do not git commit, push, or deploy. Do not touch .github/.
