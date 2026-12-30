---
name: 2d-3d-html-arcade-development
description: "Design, review, debug, or extend browser games with both 2D and 3D views, Three.js rendering, shared physics, camera controls, maps, and touch input. Use for Alien Putt or any HTML arcade game with a 2D/3D toggle, or when translating a game idea into changes across both views."
user-invocable: true
---

# 2D/3D HTML Arcade Development

Use this workflow for games where 2D and 3D are two views of one game, not separate games. Preserve the user's intended play loop and existing work; do not infer a feature is intentional just because a phase transition hides something.

## 1. Understand intent and current state

1. Read the game's local instructions, relevant source, version registry, and shared rendering libraries. Check `git status` and inspect the exact diff before editing; preserve unrelated or user-authored changes.
2. Ask only when the expected behavior is genuinely ambiguous. In a bug report, distinguish the phase and conditions: during aim, while charging, at shot release, while the ball moves, after it stops, or while paused. Reproduce the reported moment instead of substituting a nearby scenario.
3. Describe the gameplay/state change separately from the visual change. Confirm the user's desired result when a report could mean either.
4. Identify the source of truth for game state: map/course, ball coordinates and physics, score, turn/state machine. Both renderers must observe that same state.

## 2. Keep the two views coherent

- Keep physics, collisions, scoring, rules, progression, and course data independent of renderer selection. A view toggle must not restart, alter, or fork a game.
- Treat 2D and 3D as renderers of shared state. Derive geometry, walls, hazards, terrain, and materials from the same course/map definitions; avoid duplicate hand-authored layouts that can drift.
- Define coordinate conventions explicitly (for example 2D `(x,y)` to 3D `(x,height,z)`), and centralize screen/world transforms for aiming and gestures. Camera yaw, overview mode, and device orientation must not silently reverse the putt direction.
- Keep camera gestures separate from gameplay input. Test one-finger aiming, multi-touch camera gestures, mouse controls, pointer capture/cancel, pause/resume, and view switching.
- Keep local/offline dependencies local. Reuse the repository's Three.js asset rather than adding a CDN requirement to a game that must work offline.
- Visibility must follow intended game phases. If an object is required to aim, make occlusion handling clip/shorten/fade it without making it vanish; reserve hiding for an explicitly intended phase and confirm that intent.

## 3. Implement incrementally

1. Write a short checklist of behavior, rendering, input, and persistence changes before editing.
2. Make shared-state/data changes first, then 2D view, then 3D view and input transforms. Keep each step small enough to test.
3. Preserve working 2D behavior when adding 3D. A 3D rendering failure should leave a usable 2D game and should be visible in diagnostics, not silently corrupt game state.
4. Persist view preference only if the existing product behavior calls for it; test both first-run default and returning-player preference.
5. Update the game's three-part version and the version registry together when shipping changes. Do not edit unrelated games or generated files.

## 4. Validate behavior, not just load success

After any game-code change:

1. Load the real HTML game in the game runner/headless browser at phone size; inspect console/page errors and screenshots.
2. Reach a playable course, dismiss first-run tutorials/feature cards, and verify state is unpaused and the intended hole loaded.
3. Exercise the same action in both views: perform a short putt and confirm it increments strokes and moves the same ball in the same world direction. Verify toggling views mid-hole preserves ball position, velocity, score, and phase.
4. Test 3D rendering on a flat course and a course with slopes/decks/hazards where practical. Verify canvas visibility, local Three.js loading, camera setup, and no console errors.
5. Test the reported bug in its exact phase and geometry. For visibility/occlusion bugs, create an obstruction or edge position that previously caused disappearance; assert the object remains visible and sensibly clipped.
6. Test pause/resume, view toggle, and touch/camera interactions. Check runtime state with `eval` as well as screenshots; visual inspection alone can miss physics/state divergence.
7. Verify source/version registry consistency and run available diagnostics. Report which views, controls, and game phases were actually tested; do not imply untested mobile hardware behavior was verified.

## Alien Putt architecture notes

Alien Putt uses a tile map and shared 2D game state; its optional Three.js renderer draws the same course in 3D. It maps game `(x,y)` to world `(x,height,y)`, and its hills are currently described as visual terrain while game physics still uses tile-based slope forces. When changing slope behavior, deliberately decide whether slopes remain cosmetic or should affect the shared physics; do not accidentally change physics while adjusting terrain appearance. The 3D view is persisted in the save, so testing must cover both a fresh save and an existing save.
