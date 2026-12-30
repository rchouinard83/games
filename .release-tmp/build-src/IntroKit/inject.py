#!/usr/bin/env python3
"""Put (or update) a boot intro inside a game's HTML file.

    python3 IntroKit/inject.py IntroKit/scenes/slopes.js AlienSlopes/Alien-Slopes.html

Builds one <script> block from arcade-intro.js (the shared engine) plus the scene file and puts it just
before the game's last </body>. If the game already has an intro block, that block is replaced, so run
this again whenever you change the engine or the scene. A backup <game>.bak-intro is written first.
"""
import pathlib
import sys

START = '<script>\n"use strict";\n// ---------- Boot intro (same style'


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    kit = pathlib.Path(__file__).resolve().parent
    scene, game = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    html = game.read_text(encoding="utf-8")
    block = START[: START.index("// ----------")] + (kit / "arcade-intro.js").read_text(encoding="utf-8").rstrip() + "\n" \
        + scene.read_text(encoding="utf-8").rstrip() + "\n</script>\n"
    game.with_name(game.name + ".bak-intro").write_text(html, encoding="utf-8")
    if START in html:
        i = html.index(START)
        j = html.index("</script>", i) + len("</script>\n")
        html = html[:i] + block + html[j:]
        action = "replaced"
    else:
        if "function arcadeIntro" in html:
            sys.exit("This game has an intro block that doesn't start the usual way. Fix it by hand.")
        i = html.rindex("</body>")
        html = html[:i] + block + html[i:]
        action = "added"
    game.write_text(html, encoding="utf-8")
    print(f"Intro {action} in {game} (backup: {game.name}.bak-intro)")


if __name__ == "__main__":
    main()
