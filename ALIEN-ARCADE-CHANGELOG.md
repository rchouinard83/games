# Alien Arcade game changes

Prepared 2026-12-12 from the current game files and working-tree diffs.

## Android Arcade release

Prepared Android source version `0.2.8` (`versionCode: 112`) includes Alien Bowling `v1.4.1` (the reworked Glow Bowl: ceiling black lights, glowing pins that ease back to their colors as the camera nears, neon gutters) with Cosmic Lanes and the repaired post-game menu. A root Pages entry point and GitHub Actions deployment workflow were also added so GitHub Pages can publish the current launcher and games.

After committing and pushing these changes, run `bash AndroidApp/publish-apk.sh` to build and publish `AlienArcade.apk` on the GitHub `latest` release with release notes beginning `versionCode: 112`. The script verifies the published version and APK; the source version bump alone does not update the Android app.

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

The Android app previously bundled an older bowling copy (`v1.2.0`) because its generated assets were stale. Run `AndroidApp/sync-games.sh` before the next APK build to replace them with the current source. Generated `app/src/main/assets/www/` files remain ignored and are not committed.

### Cosmic Lanes, Glow Bowl, and results (v1.4.0)

- Added **Glow Bowl** as a separate lane option in every world, alongside Normal Lane, Crosscurrent, and Cosmic Lanes.
- Added a dark lane finish, blue overhead and gutter lighting, glowing alien pins, and colored ball highlights and halos. Bowling physics and scoring remain unchanged.
- Made the game version visible on the main menu.
- Repaired the post-game menu layout and preserved **Review scorecard**, **Next world**, **Bowl again**, **All worlds**, and **Change lane or ball** actions.
- Browser-tested lane selection, all five ball choices, lane switching, roll simulation, completed-game results, scorecard review, replay, and next-world navigation without page errors.

### Adult Mode dialogue (v1.2.0)

- Added new Adult Mode lines for general taunts, gutter balls, misses, light and solid hits, close calls, last-pin reactions, strikes, spares, and moving-pin events.
- Expanded scared and hit reactions so Adult Mode has more variety while keeping the original family-friendly dialogue available.
- The main-menu **Adult Mode** toggle remains saved between visits and does not change gameplay, physics, or saved scores.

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

### Bug-review fixes (v1.0.3)

- Fixed edge teleport: an obstacle hit near the slope edges could push the rider past `±(HALF − PR)` until the next frame's clamp yanked it back, and the full push could even shove the rider uphill past the obstacle. The push-out is now clamped to the playable width and never moves the rider back uphill.
- Fixed double crash penalties on the run-ending hit: a tree hit that emptied the last heart no longer also charges the sled and lava penalties in the same frame. Obstacle, sled, and lava hits are now mutually exclusive per frame (obstacle > sled > lava), and the sled bump is clamped on the slope too.
- Fixed spin-landing math: spins are scored from the rotation actually completed (`spinA`) instead of rounding the queued remainder up, so a 1.5-turn landing scores one 360 rather than a phantom 720. The wipeout check now compares the leftover spin to the distance past the last completed 360, so a big half-spin (e.g. one tap plus a half turn done) lands cleanly instead of wiping out, while landing well past a completed turn still wipes out. Goo still sticks any landing.
- Fixed a wrong crash message: an obstacle kind missing from the message table (or a future kind) showed `undefined`; it now falls back to "Bonk!".
- Fixed the stage picker icon: the right-hand pine sprite was centered past the 56-unit icon and clipped off the edge; it is now drawn fully inside.

### Art and presentation

- Added faint carved route grooves, wind-shaped snow bands, edge shading, and reflective course markers.
- Refined gate flags with shaded poles, highlights, and a small waving flag animation.
- Updated the menu, HUD, buttons, and overlays with layered color, brighter borders, depth, and interaction states.

## Checks recorded

- Alien Slopes (v1.0.3 bug fixes): both inline JavaScript blocks passed `node --check`. Verified in a headless browser: edge obstacle push stays within ±241, a last-heart tree hit over a sled and lava pool charges exactly one heart, spin landings score 150/600 for 1/2 completed turns, the half-spin-past-360 landing survives, and Goo still sticks.
- Generated all 32 Slopes runs across four stages. Checked that course object lists stayed sorted, hazards stayed clear of the intended racing line, and every lava section had an approach ramp.
- `git diff --check` passed for the Slopes change.
- This changelog does not claim a full browser playthrough for all four games.

## Related review

The Alien Defense design and alien assets were reviewed for consistency with the arcade roster. No Alien Defense game file was changed as part of these four game updates.
