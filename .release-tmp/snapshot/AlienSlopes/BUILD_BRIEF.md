# Alien Slopes 3D: build brief (overnight 2026-12-21)

Every agent chat working on this job starts here. Read this file and `PROGRESS.md`, then continue from the newest
entry. Never git commit or push.

## The owner's request (verbatim)

> I want this downhill snow board game turned into a 3d first person view. I want it realistic as possible, you can keep
> the same maps but turn it all into 3d first person downhill as the rider. make it as game studio ready. Continue to
> test in however many loops you need to do to get it all correct, make sure the game loads and plays smoothly. also
> make sure there are no bugs. use any 3d methods as possible and you can use any skills or mcp servers as needed.

The owner is asleep: don't ask questions, make sensible choices and record them in `PROGRESS.md`.

## Files

- `Alien-Slopes.html`: the 2D original. Do not change it; it is the reference for maps, characters and rules.
- `Alien-Slopes-3D.html`: the 3D version (starts as a copy of the 2D file; replace it with the 3D game).

## Rules (games/GameStandards/README.md)

- One self-contained HTML file. Shared libraries live as local files in `../lib` (three.js is `../lib/three.min.js`,
  as in Alien City Run 3D). No CDN links, no npm build step. Keep the standard menu (`../lib/arcade-menu.css`).
- Original work only.

## Tools (read `~/tools/creative/README.md`)

- three.js (`../lib/three.min.js`) for the 3D; PBR materials, fog, shadows, tone mapping.
- Post-processing (bloom, ambient occlusion, motion blur at speed): `postprocessing` or three's effect passes, vendored
  as one local file in `../lib`.
- Physics for carving, jumps, collisions, falls: Rapier (`@dimforge/rapier3d-compat`, single-file build in `../lib`) if
  hand-written physics feels weak.
- Shaders for snow, sky, terrain detail: LYGIA functions copied into the file.
- Sound: Tone.js as `../lib/tone.js` (wind rising with speed, carving, landing, music).
- Feel: read the `motion-design` and `disney-animation-rule-skill` skills for camera lean, head bob, impacts.
- Art: game-studio MCP `generate_image` for textures/sprites. Blender is running with the `blender` MCP connected: use it
  for real models (rider, board, trees, rocks, lodge) and export glTF (skill `export-pipeline`), embedded in the file.

## Test loop (repeat until clean)

1. Open the game with game-studio `play_game` (or the `webapp-testing` skill): menu loads, each map starts, the rider
   moves, steers, jumps, crashes and finishes, and the next map loads.
2. Zero console errors. Smooth: no frame hitches; keep draw calls and triangle counts reasonable.
3. Fix what you find, test again. After each loop, add a dated entry to `PROGRESS.md`: what changed, what was tested,
   what is still wrong.

## Done means

All maps playable in 3D first person from start to finish, menu and character choice working, no console errors,
smooth on this PC, sound working, and `PROGRESS.md` lists the tools used and any known limits.
