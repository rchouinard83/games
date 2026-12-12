# Alien Arcade game changes

Prepared 2026-12-12 from the current game files and working-tree diffs.

## Alien Lockdown

File: `AlienLockdown/Alien-Lockdown-gpt.html`

- Reworked the arena backdrop with a layered night-sky gradient, ambient color bloom, brighter stars, and a subtler grid.
- Added depth to arena tiles and glowing edges, and gave pickups and the expanding beam brighter highlights and glow.
- Refreshed the HUD, menu panels, buttons, and game canvas with gradients, borders, shadows, and touch-friendly spacing.
- Added small-screen sizing and reduced-motion handling.
- These differences are visual; the game rules and level data match the neighboring `Alien-Lockdown.html` file.

`Alien-Lockdown-gpt.html` is a separate GPT-named variant. It is currently an untracked file in Git; the original `Alien-Lockdown.html` was not changed.

## Alien Bowling

Files: `AlienBowling/Alien-Bowling.html`, `AlienBowling/Alien-Bowling-Orbit.js`

### Gameplay and physics

- Replaced random ball deflections with collision impulses using inverse masses and a restitution value. Removed the extra speed bleed applied after pin impacts.
- This makes ball and pin motion follow the collision simulation instead of adding random kicks.

### Art and presentation

- Added a **Meet the aliens** face list with animated alien portraits and descriptions. Refined pin faces and details, including Mother Blob's seven-eye layout and Blip's antennae.
- Added subtle lane accent lights that adapt to the selected world, a redesigned Orbit Lanes sign, and a short trail behind the rolling ball.
- Replaced the single pin monitor with two live displays: remaining pins, plus frame, score, and shot status.
- Updated the menu and in-game HUD styling, made **How to play** full width on the first menu, and removed the top-right full-screen/max-view control.

## Alien Pool

File: `AlienPool/Alien-Pool.html`

### Gameplay and controls

- Added saved **Easy / Medium / Hard** opponent difficulty and wired that selection into CPU shot planning and ball placement.
- Improved the cue's position and angle. It now stops at other balls behind the cue ball, avoiding visible shaft intersections during human and CPU shots.
- Updated pocketed-ball animation to sink, shrink, and fade; reset the ball's material and scale when it returns to play.
- Added clearer Escape and pause navigation, plus return paths from match setup and help to the screen they came from.

### Art and presentation

- Added colored room lighting, framed wall art, and Alien Arcade game advertisements; lowered the signs toward the neon wall lights.
- Cut the pockets through the table apron and under-table light strip so those pieces no longer cover the pocket openings. Refined pocket bottoms and table wood finish.
- Refreshed the menus, match setup grouping, buttons, HUD, scorecard, and active-player highlight.

## Alien Slopes

File: `AlienSlopes/Alien-Slopes.html`

### Gameplay fixes

- Fixed Mother Blob's magnet pickup logic: it moves crystals, which changes their sort order, so the game now snapshots nearby crystals and restores their y-order after each pull. This keeps later pickup searches reliable.
- Fixed obstacle separation so a collision pushes the rider away along the full contact direction, including direct-center overlaps.

### Art and presentation

- Added faint carved route grooves, wind-shaped snow bands, edge shading, and reflective course markers.
- Refined gate flags with shaded poles, highlights, and a small waving flag animation.
- Updated the menu, HUD, buttons, and overlays with layered color, brighter borders, depth, and interaction states.

## Checks recorded

- Alien Slopes: both inline JavaScript blocks passed `node --check`.
- Generated all 32 Slopes runs across four stages. Checked that course object lists stayed sorted, hazards stayed clear of the intended racing line, and every lava section had an approach ramp.
- `git diff --check` passed for the Slopes change.
- This changelog does not claim a full browser playthrough for all four games.

## Related review

The Alien Defense design and alien assets were reviewed for consistency with the arcade roster. No Alien Defense game file was changed as part of these four game updates.
