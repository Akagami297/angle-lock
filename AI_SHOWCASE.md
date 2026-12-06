# AI workflow story (draft log)

This file will back the "Best AI-Powered Workflow Story" bonus. It is an honest running log, not marketing.

## Phase 0 - first prototype (before JetBrains tools)

*Date: 2026-12-06 (WIB).* The owner chose the concept (Angle Lock, Category 3) after reading the official rules with an AI assistant ("Grok Bot"). The assistant then generated the first playable prototype in one session: engine + scoring (with unit tests), canvas renderer, booth screens, offline leaderboard, second-screen board, and a headless-browser end-to-end test that plays a real round.

This phase did **not** use any JetBrains tool - JetBrains trial codes had not arrived yet. It is recorded here so the story stays truthful; everything after this point is meant to go through WebStorm / JetBrains Air / Junie (see `TODO.md`).

What the AI did well: scaffolding quickly, writing the engine with deterministic seeds so it is testable, and building a bot-driven e2e that found real issues (backgrounded-tab throttling, layout overflow on the second screen, text collisions on the attract screen, score thresholds that did not match a full 90 s round).

What needed human judgement (to be filled in as the owner playtests): difficulty feel, whether the first ten seconds read without words, art direction.

## Phase 1+ - with JetBrains tools

_TODO: add dated entries for each Air / Junie session: prompt, what the agent changed, what we reviewed or reverted, screenshots._
