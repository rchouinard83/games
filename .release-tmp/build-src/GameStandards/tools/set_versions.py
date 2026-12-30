#!/usr/bin/env python3
"""Add (or bump) the <meta name="game-version"> tag in every game.

The Panther feedback widget (lib/panther-feedback.js) reads this meta tag to:
  - show the version badge on the load screen (bottom-right, like Alien Defense)
  - include the version in every "Report a problem" email

Version source of truth per game:
  - If the game already has <span id="gameVersion">vX.Y.Z</span> (Alien Defense
    style), that value is reused.
  - Otherwise the version comes from games/VERSIONS (folder = vX.Y.Z), default v1.0.0.

Usage:
  python3 set_versions.py            # add missing tags, reuse Defense values
  python3 set_versions.py --bump AlienBreakout   # bump one game's patch number
"""
import re
import sys
from pathlib import Path

GAMES_ROOT = Path(__file__).resolve().parent.parent.parent  # games/
VERSIONS_FILE = GAMES_ROOT / "VERSIONS"
META_RE = re.compile(r'<meta name="game-version" content="[^"]*">')
SKIP_DIRS = {"lib", "GameStandards", "IntroKit", "AndroidApp"}


def load_versions():
    versions = {}
    if VERSIONS_FILE.exists():
        for line in VERSIONS_FILE.read_text().splitlines():
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            folder, _, ver = line.partition("=")
            versions[folder.strip()] = ver.strip()
    return versions


def existing_span_version(text):
    m = re.search(r'id="gameVersion"[^>]*>\s*(v[\d.]+)', text)
    return m.group(1) if m else None


def main():
    bump = None
    if "--bump" in sys.argv:
        i = sys.argv.index("--bump")
        bump = sys.argv[i + 1] if len(sys.argv) > i + 1 else None

    versions = load_versions()
    changed = []
    for path in sorted(GAMES_ROOT.glob("*/*.html")):
        top = path.parent.name
        if top in SKIP_DIRS or top == "AlienGameLauncher" or path.stat().st_size == 0:
            continue
        text = path.read_text(encoding="utf-8")
        if "<html" not in text[:600].lower():
            continue

        ver = versions.get(top) or existing_span_version(text) or "v1.0.0"

        if bump and top == bump:
            m = re.match(r"v(\d+)\.(\d+)\.(\d+)", ver)
            if m:
                a, b, c = map(int, m.groups())
                ver = f"v{a}.{b}.{c + 1}"
                versions[top] = ver

        tag = f'<meta name="game-version" content="{ver}">'
        if META_RE.search(text):
            new = META_RE.sub(tag, text, count=1)
        else:
            # insert right after <meta charset...> or before </head>
            if re.search(r'<meta charset[^>]*>', text):
                new = re.sub(
                    r'(<meta charset[^>]*>)', rf"\1\n{tag}", text, count=1
                )
            else:
                new = text.replace("</head>", f"{tag}\n</head>", 1)
        if new != text:
            path.write_text(new, encoding="utf-8")
            changed.append((top, ver))

    # persist resolved versions back to VERSIONS
    lines = ["# Game versions — folder = version. Used by set_versions.py and",
             "# the Panther feedback widget. Bump when shipping changes.", ""]
    for folder in sorted(versions):
        lines.append(f"{folder}={versions[folder]}")
    VERSIONS_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")

    for top, ver in changed:
        print(f"  {top}: {ver}")
    print(f"{len(changed)} games updated; versions saved to games/VERSIONS")


if __name__ == "__main__":
    raise SystemExit(main())