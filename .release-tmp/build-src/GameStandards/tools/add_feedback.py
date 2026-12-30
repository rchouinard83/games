#!/usr/bin/env python3
"""Inject the Panther feedback widget script tag into every game.

Adds <script src="../lib/panther-feedback.js" defer></script> before the
closing </body> (or before </html> when a game has no </body>). Idempotent:
games that already load the script are skipped.

Usage: python3 add_feedback.py [--check]
  --check  only report which games are missing the widget
"""
import re
import sys
from pathlib import Path

GAMES_ROOT = Path(__file__).resolve().parent.parent.parent  # games/
SCRIPT_TAG = '<script src="../lib/panther-feedback.js" defer></script>'
MARKER = "panther-feedback.js"

SKIP_DIRS = {"lib", "GameStandards", "IntroKit", "AndroidApp"}


def game_files():
    for html in sorted(GAMES_ROOT.glob("*/*.html")):
        top = html.parent.name
        if top in SKIP_DIRS or top == "AlienGameLauncher":
            continue
        if html.stat().st_size == 0:
            continue
        yield html


def main() -> int:
    check_only = "--check" in sys.argv
    added, skipped, empty = [], [], []
    for path in game_files():
        text = path.read_text(encoding="utf-8")
        rel = path.relative_to(GAMES_ROOT)
        if MARKER in text:
            skipped.append(rel)
            continue
        if SCRIPT_TAG in text or "</body>" in text:
            if "</body>" in text:
                new = text.replace("</body>", f"{SCRIPT_TAG}\n</body>", 1)
            else:
                new = re.sub(r"</html>\s*$", f"{SCRIPT_TAG}\n</html>", text)
        else:
            empty.append(rel)
            continue
        if not check_only:
            path.write_text(new, encoding="utf-8")
        added.append(rel)

    print(f"widget added/planned: {len(added)}")
    for rel in added:
        print(f"  + {rel}")
    print(f"already present: {len(skipped)}")
    if empty:
        print(f"SKIPPED (no </body> or </html>): {', '.join(map(str, empty))}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())