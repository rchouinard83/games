# How to play / menu audit — 2026-12-06

> **Status: done (2026-12-06, Claude).** A closer look showed the automated pass overstated several games.
> Dr. Alien, Pipeworks, Tunnel Run, Orbit Guard, Starhop, Pool and Word Search already had per-page titles and
> SVG/HTML demos; the crawler only recognised `<canvas>` demos. What was actually changed:
> - **City Run 3D:** 6 pages with canvas demos (lanes, jump, roll, upper route, coins/score, worlds/difficulty).
> - **Dr. Alien:** + "Score big" and "Levels & bonus labs" pages (5 total).
> - **Pipeworks:** 6 pages (+ star timer, + pick your alien), Close on page 1, "How to play · N of M".
> - **Tunnel Run:** 5 fuller pages (steer, gaps, coins, faster/tighter, aliens/records), animated SVGs.
> - **Snacks:** + "Stars and worlds" page; a Sound button on the title menu (saved in `alienSnacks.v1`).
> - **Launch:** + "Stars" page.
> - **Starhop, Word Search, Pool, Orbit Guard:** Close on page 1, ◀ Back / Next ▶, "How to play · N of M".
> - **Breakout:** 7-page help (earlier the same day), intro crew fix.
>
> The original handoff list follows for reference.

An automated pass opened every game in the launcher (headless Chrome, 400×860, intro skipped) and
stepped through each How to play. The **standard** most games already meet:

- several short pages, one idea each, with **◀ Back / Next ▶** (Close on page 1, Done on the last page);
- a kicker `How to play · N of M` and a **per-page title** (`<h2>`);
- a **small looping animated demo** on every page (a `<canvas>` drawn from time `t`);
- 2–4 short bullet lines with the key words in `<b>`;
- a last page that covers **stars / unlocks**.

Reference implementations to copy from:
- `AlienBreakout/Alien-Breakout.html`: `HOWTO`, `helpMenu(page)`, `howDemo()`, plus the `helpPage` action. Done 2026-12-06.
- `AlienBowling/Alien-Bowling.html`: `HOWTO`, `help(page)`, `demo*()` functions.

Take every rule from the game's own code (constants, scoring, star rules). Don't invent mechanics.

## To do (most important first)

1. **Dr. Alien** (`DrAlien/Dr-Alien.html`)
   - Only 3 pages, no demos.
   - Every page's title is just "Dr. Alien", under an "ALIEN DEFENSE // BIO LAB" header.
   - Rebuild to about 5 pages with titles and demos:
     - controls (tap = rotate, swipe = move, swipe down / Soft Drop);
     - matching 4 in a row or column;
     - falling halves and chain clears;
     - clearing every spore to advance, and when the stack blocks the top;
     - stars / score, and the bonus levels 21–25 unlocked by the level-20 Great Escape video.
2. **Alien Pipeworks** (`AlienPipeworks/Alien-Pipeworks.html`)
   - 4 one-line pages with no demos; every title is "Alien Pipeworks".
   - Add per-page titles and demos: place pipes, route around blocked tiles, undos (3 per level), star timer.
   - Add a stars page (how many ★ for what) and explain the Blip/Jelly/Runner row counts (4/6/8).
3. **Alien Tunnel Run** (`AlienTunnelRun/Alien-Tunnel-Run.html`)
   - 3 one-line pages, all titled "How to Play".
   - Give each page a real title and 2–3 bullets: steering (circle the joystick or ← →), gaps and boulders, coins, speed-up per clear.
   - Add a page on difficulty (Blip/Jelly/Runner) and best scores.
4. **Orbit Guard** (`OrbitGuard/Orbit-Guard.html`)
   - 4 pages, every title is "Orbit Guard".
   - The help screen also shows the title-screen header (tagline + "The Oort Gate · First Contact · Sector 1/4 · Mission 1/4…") above the help. Hide that header on help pages.
   - Add per-page titles: Lead the shot · Chain blasts · Armor & probes · Waves, cities and stars.
5. **Alien City Run 3D** (`AlienCityRun/Alien-City-Run-3D.html`)
   - 4 pages, no demos, very short.
   - Add demos, plus a page on coins / scoring / what ends a run, and on the three worlds and three difficulties shown on the menu.
6. **Alien Starhop** (`AlienStarhop/Alien-Starhop.html`)
   - 6 good pages but **no demos**. Add a small demo per page: run/jump, double/wall jump, dash/bash, hearts and ? blocks, three stars, bosses.
   - Its kicker says "STEP N OF 6". Switch to "How to play · N of 6" to match.
7. **Alien Pool** (`AlienPool/Alien-Pool.html`)
   - 7 good pages but **no demos**. Add simple top-down demos: aim line, power pull, spin dot, 8-ball groups, 9-ball lowest-first, call shot, cut-throat.
8. **Alien Word Search** (`AlienWordSearch/Alien-Word-Search.html`)
   - Kicker "STEP N OF 4". Switch to "How to play · N of 4". Otherwise fine.
9. **Alien Snacks** (`AlienSnacks/Alien-Snacks.html`)
   - Help is fine, but there's no page on stars / unlocking worlds. Add one.
   - The title menu has **no Sound button**, unlike the other games. Add one, wired to the existing `alienSnacks.v1` sound setting.
10. **Alien Launch** (`AlienLaunch/Alien-Launch.html`)
    - Pages are one sentence each. Expand to 2–3 bullets and add a stars page (the menu shows "0 of 36 stars" but help never explains stars).

Checked and fine: Defense, Bowling, Slopes, Snake, Lockdown (help behind the "?" button), Rocks, Pachinko, Pop,
Sweeper, Lob, Landing, Herd, Breakout, Putt, Crossing, Muncher, Ball (help for each mode).

## Rules while editing

- Before editing each game, copy it to `<file>.bak-2026-12-07`. `.gitignore` already ignores `*.bak-2026-*`.
- Menus: no empty cell in two-column button grids. Put Back beside the last option.
- Keep it working at phone size (390×844) and in landscape (844×390). Nothing may overlap or need sideways scrolling.
- Test each game in a browser:
  - open How to play, click Next through every page and Back once, then Done;
  - the browser console must show **no errors**.
- If a game has a boot intro, check it still plays: `python3 IntroKit/preview.py <Game>/<file>.html`.
- Delete any test screenshots or browser profiles you create (`/tmp` filled up once).

## When everything above is done: commit and push

The owner has asked for this to be pushed when the work is finished. Follow `../CLAUDE.md` exactly:

1. `cd ~/Documents/VSCode-Repo/games && git status`
2. `git add` only the game files you changed, this audit file, and `AlienBreakout/Alien-Breakout.html`
   (it already has the new 7-page help from 2026-12-06). **Never `git add -A`.**
   - `AndroidApp/app/src/main/java/com/pantherstudios/arcade/MainActivity.kt` and `lib/panther-feedback.js`
     were already modified before this task. They are **not** part of it, so leave them out unless the owner says otherwise.
   - Never commit `.bak` files, `.env`, keys, `node_modules`, logs or screenshots.
3. Commit with a conventional message, for example:
   `docs: paged How to play with demos for Dr. Alien, Pipeworks, Tunnel Run, Orbit Guard, City Run, Starhop, Pool, Word Search, Snacks, Launch`
4. `git push origin main`. Never force-push.
   If the push is rejected: `git pull --rebase`, then report any conflicts. Don't resolve them destructively.
5. Report which games changed and paste the commit hash.
