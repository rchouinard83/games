# IntroKit: boot intros for Alien Arcade games

Every game opens with a short animated intro, then fades into its menu. This folder has everything needed to
make one: the shared engine, each game's scene, and two helper scripts.

| File | What it is |
|---|---|
| `arcade-intro.js` | The shared engine, `arcadeIntro(cfg)`. Same in every game. |
| `scenes/<game>.js` | One game's settings and scene drawing. |
| `inject.py` | Puts the engine + a scene into a game's HTML (or updates it). |
| `preview.py` | Renders still frames of an intro at phone, desktop and landscape sizes. |

Games stay single files that work on their own: the intro is **copied into** each game's HTML as its last
`<script>`, not loaded from here. These files are the master copies, so edit here, then run `inject.py`.

## What every intro looks like

All intros share one structure, so the arcade feels like one family:

- **6.2 seconds**, then a fade into the menu. Plays on every load.
- **Title** bounces in letter by letter at the top (two words, e.g. ALIEN / SLOPES).
- **Four beats** of 1.25 s each. Each beat has a **ribbon** label (often the four worlds: Oort/Moon,
  Jupiter/Comet, Mars/Lava, Earth) and one **action that lands at 0.55 of the beat** with a comic star-burst
  word ("ZAP!", "GATE!", "POP!") and a sound.
- **Loading bar** at the bottom with an alien running along it, and **tips** under it (real controls and rules
  from the game's How to Play).
- **Finale** at 5 s: a big burst word over the bar ("CURED!", "HOME FREE!").
- **Skip intro** (top left), Enter, Space or Esc skip it. **Sound** button (top right) uses the game's own
  sound setting. A chiptune loop ("Rocket Hop") plays underneath.
- **Sound autoplays** when the browser allows it. Phones block audio until the first touch, so the sound
  starts on the first tap or key press instead.
- **Reduced motion** (phone or OS setting) skips the intro.

The action area is the band from 33% to 77% of the screen height (`R` below); the title and ribbon sit
above it and the bar below it. Keep scenes inside it and they fit phones, desktops and landscape phones.

## Which games have one

| Game | Scene | Engine |
|---|---|---|
| Alien Defense, Alien Bowling, Alien Pool | Their own older intro code (the originals this style comes from) | Built in |
| Dr. Alien | "Code Spore", hand-written in `Dr-Alien.html` (`introSplash`) | Built in, same layout |
| Word Search | `scenes/wordsearch.js`: words found across, down, diagonal, backwards | IntroKit |
| Snake | `scenes/snake.js`: saucer rescues three aliens and tows them home | IntroKit |
| Lockdown | `scenes/lockdown.js`: force beams fence the aliens in | IntroKit |
| Rocks | `scenes/rocks.js`: a rock cracked in each world, then a hunter | IntroKit |
| Pachinko | `scenes/pachinko.js`: balls bounce through pegs, pods pop, free ball | IntroKit |
| Pop | `scenes/pop.js`: match three, bank shot, chain pop, goo bomb | IntroKit |
| Slopes | `scenes/slopes.js`: gate, ramp spin, lava jump, sled dodge, Gobbler behind | IntroKit |
| Sweeper | `scenes/sweeper.js`: dig open, flag an egg, dig safe, clear the field (tiles recolour per world) | IntroKit |
| Lob | `scenes/lob.js`: goo duel across four skylines; crater, miss, direct hit, knockout | IntroKit |
| Landing | `scenes/landing.js`: routes drawn to pad, runway, carrier, then a Mayday ship (game's `drawShip`) | IntroKit |
| Herd | `scenes/herd.js`: Basher, Builder, Digger, then the saucer beams the herd up (game's `alienArt`) | IntroKit |
| Putt | `scenes/putt.js`: one putt per world: ice slide, gravity well, bank shot, windmill hole in one | IntroKit |
| Ball | `scenes/ball.js`: Sumo bump and knock-off, then Glide takeoff and bullseye drop | IntroKit |
| Crossing | `scenes/crossing.js`: hop lanes, ride a raft, maglev whooshes past, land on the pad | IntroKit |
| Breakout | `scenes/breakout.js`: a prison cell freed in each world (game's `WORLDS` + `drawCrew`), chain of three | IntroKit |
| Orbit Guard | `scenes/guard.js`: meteor, fast probe, chain blast, armored meteor (game's `SECTORS` colours) | IntroKit |

## Adding an intro to a game

1. Copy the closest scene in `scenes/` to `scenes/<game>.js`.
2. Change the settings (see the table below) and write the `scene()` drawing.
3. Put it in the game: `python3 IntroKit/inject.py IntroKit/scenes/<game>.js <Folder>/<Game>.html`
4. Check the frames: `python3 IntroKit/preview.py <Folder>/<Game>.html`, then open the printed folder's
   `sheet.png`. Fix anything that overlaps or runs off the screen, re-run inject, re-check.
5. Open the game in a browser and watch it once with sound.

Run the scripts from the `games` folder. `inject.py` makes a `<game>.bak-intro` backup each time.

### Settings (`cfg`)

| Key | What it does |
|---|---|
| `title` | Two title words, e.g. `["ALIEN", "POP"]`. `titleScale` resizes them (default `[0.78, 1]`). |
| `titleColors` | Top/bottom gradient for each word, e.g. `[["#fff6c8", "#ffd25d"], ["#ffe6f4", "#ff8bd0"]]`. |
| `beats` | Four `{ label, ribbon }`: ribbon text and its colour (pick colours dark enough for white text). |
| `barColors` | Loading-bar gradient colours. `runner`: alien id that runs along the bar. |
| `finale` | `{ word, col }` for the ending burst. |
| `tips` | 4 or 5 short tips, taken from the game's real How to Play. |
| `bg` | Background colour shown before the first frame. |
| `beep(f, dur, type, vol, delay, slide)` | Adapter to the game's own `tone()` (argument order differs per game, see below). |
| `soundOn()` | True when the game's sound setting is on **and** its audio context is running. |
| `toggleSound(on)` | Turns the game's sound setting on/off and saves it. Leave out if the game has no setting. |
| `unlock()` | The game's audio start function, usually `audio()`. |
| `refreshMenu()` | Updates the menu's Sound button text after the intro changes the setting. |
| `sounds` | Optional overrides or extra named sounds: `plink`, `whoosh`, `shoot`, `hit`, `win`, or your own. |
| `music: false` | Turns off the chiptune loop. `transpose` shifts its melody (semitones). |

### The scene

`scene(c, W, H, t, A)` draws the whole background and action for time `t` (seconds). `A` holds:

- `A.lv`: current beat 0–3. `A.b`: how far through the beat, 0–1 (it stays 1 after 5 s).
- `A.R`: the action area `{ x0, x1, y0, y1, w, h, cx, cy }`.
- `A.play(key, name, ...args)`: play the named sound once per key, e.g. `A.play("h" + lv, "hit")`.
- `A.kit`: helpers: `HIT` (0.55), `BEAT` (1.25), `clamp`, `lerp`, `hash`, `easeOutBack`, `easeOutBounce`,
  `shade`, `txt` (outlined bubbly text), `burst(c, x, y, r, age, word, colour)`, `sparkle`, `starPath`,
  `sky(c, W, H, t, [top, mid, bottom])` (gradient + twinkling stars), and `saucer(c, x, y, r, t, colour, tilt, pilot)`.

Use the game's own art where it exists (`CHARS.draw(c, id, x, y, size, t, hop, tilt)` for the aliens, plus
things like Slopes' `drawRider` / `drawGob`). Draw from `t` only (no stored state), so the frame is the same
however you get there: that is what lets `preview.py` render exact stills.

A beat usually goes: set up (0–0.1), the action travels (0.1–0.55: a capsule flies, a beam grows, a ball
bounces), it lands at `HIT` with `A.play(...)` and `kit.burst(..., (b - HIT) / 0.42, "WORD!", colour)`, and
the result stays visible for the rest of the intro (cleared jars, popped bubbles, freed aliens).

### Sound adapters by game

| Game | `tone()` arguments | Sound setting |
|---|---|---|
| Rocks, Pachinko, Pop, Slopes, Sweeper, Lob, Ball, Crossing, Lockdown, Putt | `tone(f, dur, type, vol, slideTo, delay)` | `SAVE.sound` + `save()` (Lockdown, Putt: none, always on) |
| Snake | `tone(f, dur, type, vol, delay, slide)` | `soundOn` + `store.set("alienSnakeSound", ...)` |
| Landing | `tone(f, dur, type, vol, delay, slide)` | `SAVE.sound` + `save()` |
| Breakout, Orbit Guard | only `tone(hz)`, so the scene builds its own oscillator on `audioContext` / `audio` | `sound` + `save()`; unlock with `unlockAudio()` / `wakeAudio()` |
| Herd | none (only a fixed `blip()`), so the scene builds its own oscillator on `AC` | `soundOn` + `localStorage "alienHerd.sound"` |
| Word Search | `tone(f, dur, type, vol, delay)` | `SAVE.sound` + `persist()` |

Copy the adapter lines from the scene of a game with the same pattern.

## Things that went wrong before (avoid them)

- **Don't drive the real game engine for the intro.** Slopes' first intro ran the live game as a 19-second
  demo: the game's score bars showed, its buttons sat under Skip, and the stage timing broke. A drawn scene
  is shorter, exact and testable.
- Breakout and Orbit Guard have no `CHARS`: the bar runner and saucer pilot are simply skipped there.
- `CHARS` is a top-level `const`, so test for it with `typeof CHARS !== "undefined"`, not `window.CHARS`.
- Keep words out of the ribbon/title band and the bar band; check the 844×390 landscape frame, it is the tightest.
- After an intro, delete test files: `preview.py` does this itself (no `__introtest.html` or Chrome profiles left behind).
