# Map 2 plan — "Night Quay" (working title)

Not built yet. This is the concrete design so the next (JetBrains-tool) pass can implement it without inventing names or geometry on the fly.

## Why a second map

Judges asked for high replayability at a booth. One courtyard is already a complete loop; a second original layout, picked at random (or by a short attract toggle), doubles variety without teaching a new mechanic. Same five-call, pre-aim, peek, ally-trap rules.

## Constraints

- Fully original names, silhouette, and art. No Riot maps, sites, or callouts (not "Ascent A Main", not "Haven", not "Haven Garage", etc.).
- Same logical canvas (1600×900), same `Angle` interface in `src/angles.ts`.
- Same engine. The engine should take an `Angle[]` (and maybe a map id) rather than importing a hardcoded `ANGLES`.
- Must remain readable in the first 10 seconds with no tutorial: five distinct silhouettes, glowing signs, one callout.

## Layout (plan view, 1600×900)

A waterfront dock at night: dark water in the lower third (replacing the current perspective grid or sitting under a wet pier), a quay wall, and five openings along a warehouse front.

| id | Callout | Shape | Placement (plan) | Colour (working) | Notes |
|---|---|---|---|---|---|
| lamp | LAMP | round / porthole | Far left, mid height, circular hatch under a hanging lamp | `#ffd24a` | Warm lamp bloom is the teachable landmark |
| cratewalk | CRATEWALK | slot | Low-left, a gap between stacked quay crates (original crate language, not VALORANT "boxes") | `#5dffa6` | Low peek, similar role to current CRATE |
| hoist | HOIST | slit / tall | Centre, a freight-hoist shaft in the warehouse | `#b78bff` | Tall and tight, like SPIRE, with a hook silhouette on the lintel |
| gangway | GANGWAY | arch | Mid-right, an arched boarding mouth onto a gangway | `#2ee6ff` | Wide arch, opposite side from LAMP so left/right reads clearly |
| stern | STERN | gate | Far right, a rectangular stern-door in a moored hull | `#ff8a4a` | Hazard striping on the lintel, as a cousin of DOCK, not a copy |

Suggested head-height spots (to be playtested and nudged):

- LAMP ~ (220, 500), opening ~170×170 circle
- CRATEWALK ~ (500, 620), opening ~240×130 slot
- HOIST ~ (800, 340), opening ~70×300 slit
- GANGWAY ~ (1120, 480), opening ~200×320 arch
- STERN ~ (1420, 510), opening ~210×230 gate

Signs sit just above each opening, same 150×36 language as map 1.

## Art direction (still procedural canvas, no licensed assets)

- Sky: deeper indigo, fewer stars, a different original "planet" or none (a distant lighthouse sweep instead — original, not a known mark).
- Mid: warehouse corrugated panels, a crane arm crossing the upper third, sodium-lamp cones.
- Foreground: wet pier boards, a coiled rope, two bollards. These can mask the lower body of a CRATEWALK peek the way the current crates mask CRATE.
- Water: simple reflected verticals, slow shader-less shimmer (a time-offset alpha on a prerendered strip) so the prerendered-layer approach in `src/render.ts` still works. If shimmer needs time, keep only the water strip dynamic.

## Integration plan (implementation order)

1. Refactor `ANGLES` into `maps.ts`: `export const MAPS = { yard: { id, name, angles }, quay: { ... } }` and pass the active map into `Round`, `drawScene`, `buildLayers`.
2. Draw Night Quay static layers (bg structures, fg rim + pier props) next to the existing `paintBackground` / `paintForeground`, selected by map id.
3. Attract screen: a small "YARD / QUAY" toggle, default random map per round (`Round` already takes a seed; pick the map from `seed & 1` unless the player pinned one).
4. Results and the TV board can show the map name as flavour (`YARD` / `QUAY`) without changing scoring.
5. Extend e2e: one short round on each map (seed that forces quay, seed that forces yard).
6. Do **not** add double-peeks or mid-call fake-outs in the same pass as the new art; those are a later variety pass on top of a stable two-map loop.

## Open questions (decide in the JetBrains-tool pass)

- Pin vs random: booth staff may want a fixed map for a fair daily leaderboard. Recommendation: random by default, staff menu can pin a map, and today's board can be global (not per-map) so we don't split the spectacle.
- Voice callouts should speak the new names (`LAMP`, `HOIST`, …) from the same original-voice set as map 1.
