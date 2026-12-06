# Alien Arcade game standards

Use these conventions when building a game or changing an existing game's menus. Apply the campaign conventions to games with campaigns and keep endless games focused on starting a run.

## Menu order

| Screen | Order |
|---|---|
| **Opening menu** | Game title and a short objective. Show one alien or difficulty picker when applicable. Show stage cards directly for campaigns, or **Play** for an endless game. Put **How to Play**, any sound or music controls, and **Back to Alien Arcade** below the main choices. |
| **Stage screen** | Stage name, selected difficulty and progress, numbered level grid, **Back**, then **Back to Alien Arcade**. **Back** returns to the game menu. |
| **Pause menu** | **Resume** first, then any applicable retry, help, or stage actions. End with **Back** to the game menu, then **Back to Alien Arcade**. |
| **Level clear** | Show the result, stars or score, and available progression actions inside the popup. Use **Next Level** or **Next Stage** when unlocked, then **Play Again** and **All Levels** where applicable. |
| **Run over** | **Play Again**, **Next Stage** if available, **Back**, then **Back to Alien Arcade**. |

Keep **Back to Alien Arcade** inside the same menu panel as the other actions, with space above it. Use short illustrated **How to Play** steps with **Back**, **Next**, and **Done**. Make help available from Pause when it applies during play. A separate question-mark button uses space that the HUD may need on phones.

## Worlds, levels, and progress

- Standard world order is **Oort Gate → Jupiter → Mars → Earth**. A tutorial can be named **Oort Gate Training**.
- For a campaign, use stage cards with progress and a numbered level grid inside each stage. Dim locked cards and tiles, show a lock icon, and disable selection. State the unlock requirement.
- Use one star as the next-level threshold in star-based campaigns. In score-based campaigns, label **Stage Best** and the required **unlock score** separately.
- Keep progress separate when character choice sets difficulty. Preserve saves by world identity if world ordering changes.

## Characters and difficulty

- Show **Blip → Jelly → Runner** first. Use them in that order for **Easy → Medium/Normal → Hard** when the alien and difficulty are the same choice.
- Use familiar character portraits in the picker and show the selected character in the role they play, such as the ship's pilot or the lead saucer in Snake.
- Keep one difficulty picker in the menu flow. Downstream screens can show the current choice. Tune speeds and other difficulty values to the individual game.

### Alien Snake chooser

In [Alien Snake](../AlienSnake/Alien-Snake.html), the opening menu says **Choose your alien** and shows three illustrated buttons in one row. Each button has the alien’s portrait, name, and difficulty label.

| Position | Alien ID | Button label | Starting speed |
|---|---|---|---|
| Left | `blip` | **Blip · Easy** | Base |
| Center | `jelly` | **Jelly · Normal** | 4% faster |
| Right | `runner` | **Runner · Hard** | 8% faster |

Tapping an alien selects that difficulty and immediately opens **Choose a stage** in this order: **Oort Gate → Jupiter → Mars → Earth**. The stage screen shows progress for the chosen alien. Tapping an unlocked stage starts at level 1. Every five rescues advances the in-run level, up to level 10. The chosen alien pilots the lead saucer, and rescued aliens ride in the pods behind it.

## Gameplay layout

- Follow Alien Breakout's compact HUD and framed playfield. Put **Best** near the right and a button labeled **Pause** beside it at the far right. Pause opens the menu.
- Fit the visible phone viewport, including safe areas. Keep Pause and frequently used controls visible, and verify narrow layouts with the browser chrome showing.
- Keep controls close to the playfield and group related actions. Keep the primary action visually distinct.
- Save **Best** automatically when the game uses a local high score.

## Launcher and packaging

- Keep **Alien Defense** first. Place the newest two releases immediately below it, newest first, with a **New** badge.
- Each new game must ship as one self-contained HTML file. Keep its markup, CSS, JavaScript, and required game assets in that file so it runs on its own. Embed the standard menu styles from [arcade-menu.css](../lib/arcade-menu.css).

### Register a new game

After finishing a game, add its entry to the `GAMES` array in [AlienGameLauncher.html](../AlienGameLauncher/AlienGameLauncher.html). Each entry needs a `name`, genre `tag`, accent `color`, `href`, `art` drawing function, and short `desc`. Use a game path relative to the Games root, such as `AlienPipeworks/Alien-Pipeworks.html`.

Insert the entry immediately after Alien Defense and set `isNew: true` on the newest two games. Remove the flag from older entries when they roll out of those spots. Open the new card from the launcher and check that **Back to Alien Arcade** returns to it.

## Reference games

- [Alien Breakout](../AlienBreakout/Alien-Breakout.html) for HUD layout, Pause placement, and the steering pad.
- [Alien Lockdown](../AlienLockdown/Alien-Lockdown.html) for stage cards, level grids, locks, and star-based progression.
- [Alien Slopes](../AlienSlopes/Alien-Slopes.html) for illustrated character selection.
- [Alien Pipeworks](../AlienPipeworks/Alien-Pipeworks.html) for the results popup and next-level action.
- [Alien Snake](../AlienSnake/Alien-Snake.html) for alien-first setup and score-based stage unlocks.

### Alien artwork

Use [Alien Defense’s attacker gallery](../AlienDefense/Design/attacker-design.html) as the visual reference. It shows the animated silhouettes, colors, eyes, and movement for each alien. Blip is the green one-eyed blob, Jelly is the blue floating jellyfish, and Runner is the yellow alien with long legs and eye stalks. The gallery calls that Runner design **Zip**.

For reusable canvas artwork, inspect the `CHARS` definitions in [Alien Slopes](../AlienSlopes/Alien-Slopes.html). Bring the relevant drawings into the new game’s HTML so the game stays self-contained.

## Boot intro

Every game opens with a 6-second animated intro (title bounces in, four beats with a ribbon and a burst word,
loading bar with tips, finale), then fades into its menu. Skip button, Enter, Space or Esc skip it; sound
autoplays when the browser allows it. Build new ones with the shared engine and scripts in
[IntroKit](../IntroKit/README.md): copy a scene, run `inject.py`, check frames with `preview.py`.
Draw the intro as its own scene; don't run the live game engine as a demo.
