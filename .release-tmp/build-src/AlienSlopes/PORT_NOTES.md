# Alien Slopes 2D → 3D: ported data (extracted 2026-12-21)

Source: `Alien-Slopes.html` (128 KB, 1488 lines). Do NOT re-read it whole; this file has what the 3D build needs.
Units from the 2D game: slope is 500 wide (x = −250..250), course runs downhill in +y, length ≈ 7000+. PR (rider radius) = 9.

## Core numbers
- `LEVELS = 8`, `HALF = 250`, `PR = 9`, `MAX_HEARTS = 3`, `BASE_TOP = 430`, `DRAG = 1.5`, `MAX_H = 1.45` (rad steering).
- `SCORE = { gate: 100, crystal: 10, spin: 150, smash: 25, air: 40 }`. Missed gate −50, crash −100. Stars: 3 = all gates, 2 = ≥70%, else 1.
- Spin: tap in air adds a full 360 (max 3 queued). Landing with >half a spin left over = wipeout (unless char has `stick`). Score = `150 * spins²`. Big air (>0.75 s) = +40.
- Physics (2D, in `ride()`): accel `A = top*DRAG`, drag `DRAG*s`, skid `260*|h-d|`, brake `240`. Steering `p.h` moves toward finger `tH` at `4.2*turn/s`; heading `d` chases `h` at grip 12 (snow) / 1.1 (ice) / 6 (goo) / 1.6 (air). Edge of slope at `|x| > 241` bounces.
- Jump: `launch(vz)`, gravity `S.grav` (stage grav 430 moon / 900 others), z arc. Ramps launch `max(300, 220+0.4*s)`. Moguls launch 125. Lava crash launches 330.

## Stages (`STAGES`, index 0..3)
| # | name | short | sky (top→bottom) | snow / snow2 | grav | twist |
|---|------|-------|------------------|--------------|------|-------|
| 0 | Moon Slopes | Moon | #26305a → #0a0f22 | #dfe2f2 / #bfc4de | 430 | craters |
| 1 | Comet Run | Comet | #123a52 → #04121c | #e8f8ff / #c4e6f4 | 900 | ice |
| 2 | Lava Ridge | Lava | #3a1408 → #100403 | #d9d0cd / #b8aca8 | 900 | lava |
| 3 | Earth, Home Run | Earth | #163a5c → #06121e | #f5f9ff / #d8e2ef | 900 | sleds |

intros (HTML, keep): Moon "Low gravity: every jump floats for ages. Steer round craters, they swallow your speed."
Comet "Ice sheets are fast but slippery: you keep sliding the old way before the turn bites."
Lava "Lava rivers cross the slope. Hit the ramp to jump them, or find the rock bridge."
Earth "Home at last, but snow sleds zip across the slope. Watch them and time your gap."

## `levelInfo(s, l)`
`pace = s===0 ? 1 - max(0,3-l)*0.02 : 1`; `len = 7000 + l*600 + s*800`; `dens = 6 + l*1.2 + s*1.8`;
`gap = max(66, 126 - l*5 - s*8)`; `swing = min(170, 50 + l*11 + s*16)`; `spacing = 560 - s*20 - l*6`;
`chase = (165 + l*7 + s*15) * pace`; `gd = (s*8 + l)/31`; `clear = max(38, 50 - l - s*2)`.

## Course generation (`genLevel`) — mirror this logic in 3D
Seeded RNG: `seeded(s*977 + l*131 + 7)`; `s = seed % 2147483647` (if ≤0 add 2147483646), then `s = (s*16807) % 2147483647`.
- Gates: start `y=520`, step `spacing * rand(0.85,1.15)`; `x = clamp(side*rand(20, 20+swing), ±(HALF-gap/2-34))`, `side` alternates; until `len-340`.
- Racing line: knots `[{y:-400,x:0},{y:200,x:0}, ...gates, {y:len+600,x:0}]`; `lineX(y)` eases with `1-cos(t·π)/2` between knots.
- Lava rivers (stage 2 only): every other gate gap, `y = mid(i)`, `h = 40+l*1.5`, a rock `bridge {x, w:52}` offset 95..170 from the line, and a `ramp {x:lineX(y-92), y:y-92, w:70, h:30}`.
- Ramps/boosts between gates: `i%3===1` → ramp `{x:lineX(y), y, w:58, h:30}`; `i%3===2` → boost `{w:34, h:44}`; skip if within 200 of lava.
- Ice (stage 1: 2.6+l*0.15 per 1000 len; stage 3: 0.7): ellipses `{x, y, rx:rand(50,115), ry:rand(26,58)}` near the line.
- Craters (stage 0: 2+l*0.25 per 1000): radius rand(17,30), kept off the line, gates, pads and each other.
- Obstacles: `n = len/1000 * dens`, kinds from `MIX[s]` below, each `{kind,x,y,r,clear,smash}`; rejected near line (`clear+ r`), gates, lava, pads, other obstacles, craters.
- Moguls: `len/1000*3` bumps `{x,y}`.
- Crystals: strings along the line between gate pairs (`t=0.3..0.75` step 0.1), plus 3 per 2 random obstacles nearby.
- Sleds (stage 3: 1.1+l*0.15 per 1000): `{x, y, vx:±rand(85+l*8,125+l*8), r:13, col}` bouncing at `±(HALF-18)`.
- `KINDS`: pine {r:10, clear:36}, sapling {r:7, clear:16, smash:true}, rock {r:11, clear:14}, snowman {r:9, clear:20, smash:true}, ufo {r:20, clear:22}.
- `MIX`: s0 {pine .3, sapling .2, rock .35, ufo .1, snowman .05}; s1 {pine .35, sapling .2, rock .3, snowman .1, ufo .05};
  s2 {pine .35, rock .4, sapling .1, ufo .1, snowman .05}; s3 {pine .45, sapling .2, snowman .15, rock .15, ufo .05}.

## Characters (`CHARS` ids and colours) / `STATS`
| id | name | colour | STATS: name, effect |
|----|------|--------|---------------------|
| blip | Blip | #5dff9b | All-rounder, +1 heart (`hearts:1`) |
| runner | Runner | #ffe35d | Speed: `top:1.13`, `turn:0.9` |
| goo | Goo | #ff8bd0 | Grip: `turn:1.3`, `grip:3`, `stick:true` |
| jelly | Jelly | #7ab8ff | Float: `float:0.62` (gravity ×) |
| chonk | Chonk | #ff8f5d | Tank: `turn:0.82`, `smash:true` |
| mother | Mother Blob | #ff5d7a | Magnet: `magnet:95` |

## Frost Gobbler
Starts at `y = -560`, speed `L.chase`, inactive until `rideT > 1.2`, then chases. Every `15 - 6*gd + rand*5` s (only if gap > 220) it **lunges** at `p.s + 260` for 2.4 s until gap ≤ `170 - 70*gd`, then rests 1.6 s at `min(v, p.s*0.6)`. Falls back to `p.y - (720 - 140*gd)` if too far. Catches you if `gap < 26 && |p.x-gob.x| < 40` → lost. Crash pushes it back `60 + 70*gd`; missed gate speeds it up.

## Controls / UI / save
- Touch drag anywhere on the canvas: rider steers toward finger; far to the side = sharper; all the way across = brake. Keyboard ← → steer, ↓ brake, tap/space in air = spin.
- HUD chips: stage, level, hearts (♥), gates `hit/total`, score. Buttons: fullscreen, help (?), pause.
- Save key `alienSlopes.v1`: `{best: [[8]×4], score: [[8]×4], char, seenHelp, sound}` in localStorage. `?all` query unlocks every level.
- Menu flow: title → worlds (4 stages) → stage (8 level buttons) → setup (alien) → chars → play → help-once → run → result (stars, next run button).
- Fullscreen button, Add-to-Home-Screen sheet for iOS, boot intro (arcadeIntro) ~6 s, skip button.
