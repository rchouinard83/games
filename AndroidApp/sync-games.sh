#!/usr/bin/env bash
# Sync the Alien Arcade HTML5 games into the Android app's web assets.
#
# Mirrors the games/ folder layout into app/src/main/assets/www/ so the
# launcher's ROOT-relative links (../AlienGameLauncher/..., AlienX/Alien-X.html)
# resolve inside the WebView exactly like they do in a browser.
#
# Run this after changing or adding any game, then rebuild:
#   ./sync-games.sh && ./gradlew assembleDebug
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GAMES_ROOT="$(cd "$HERE/.." && pwd)"
DEST="$HERE/app/src/main/assets/www"

rm -rf "$DEST"
mkdir -p "$DEST"

# Game folders + the launcher + shared libs. Skip dev-only stuff.
for dir in "$GAMES_ROOT"/*/; do
  name="$(basename "$dir")"
  case "$name" in
    AndroidApp|GameStandards|IntroKit|TestProjects|SkylandersStadium|*.code-workspace) continue ;;
  esac
  rsync -a \
    --include='*/' \
    --include='*.html' --include='*.js' --include='*.css' \
    --include='icons/' --include='icons/*' \
    --include='lib/' --include='lib/*' \
    --exclude='*' \
    "$dir" "$DEST/$name/" 2>/dev/null || true
done

# Shared libs at the games root (three.min.js, arcade-menu.css)
rsync -a "$GAMES_ROOT/lib/" "$DEST/lib/" 2>/dev/null || true

# Launcher entry point: the WebView loads this.
if [[ ! -f "$DEST/AlienGameLauncher/AlienGameLauncher.html" ]]; then
  echo "ERROR: launcher missing from sync — check games root" >&2
  exit 1
fi

count=$(find "$DEST" -name '*.html' ! -path '*previews*' ! -name '*.bak*' | wc -l)
size=$(du -sh "$DEST" | cut -f1)
echo "Synced $count HTML pages, $size total → $DEST"