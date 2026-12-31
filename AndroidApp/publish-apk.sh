#!/usr/bin/env bash
# Build Alien Arcade and replace the APK on GitHub's permanent `latest` release.
# Run after committing the game/version changes so the APK contains that snapshot.
# --build-only: sync and build the APK but leave GitHub alone (to test a build, from any computer).
set -euo pipefail
BUILD_ONLY=0
[[ "${1:-}" == "--build-only" ]] && BUILD_ONLY=1

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$HERE/.." && pwd)"
GRADLE_CONFIG="$HERE/app/build.gradle.kts"

VERSION_CODE="$(sed -n 's/^[[:space:]]*versionCode = \([0-9][0-9]*\)$/\1/p' "$GRADLE_CONFIG")"
VERSION_NAME="$(sed -n 's/^[[:space:]]*versionName = "\([^"]*\)"$/\1/p' "$GRADLE_CONFIG")"
[[ "$VERSION_CODE" =~ ^[0-9]+$ && "$VERSION_NAME" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || {
  echo "ERROR: Invalid Android version metadata in $GRADLE_CONFIG" >&2
  exit 1
}

if (( ! BUILD_ONLY )); then
command -v gh >/dev/null 2>&1 || {
  echo "ERROR: Install and authenticate GitHub CLI before publishing (gh auth login)." >&2
  exit 1
}
gh auth status >/dev/null 2>&1 || {
  echo "ERROR: GitHub CLI is not authenticated. Run: gh auth login" >&2
  exit 1
}
gh repo view rchouinard83/games >/dev/null 2>&1 || {
  echo "ERROR: Cannot access rchouinard83/games with this GitHub account." >&2
  exit 1
}

REMOTE_CODE="$(gh api repos/rchouinard83/games/releases/latest --jq '.body' | sed -n 's/^versionCode: \([0-9][0-9]*\)$/\1/p' | head -n 1)"
[[ "$REMOTE_CODE" =~ ^[0-9]+$ ]] || {
  echo "ERROR: Could not read versionCode from the latest release." >&2
  exit 1
}
if (( VERSION_CODE <= REMOTE_CODE )); then
  echo "ERROR: New versionCode $VERSION_CODE must be greater than published $REMOTE_CODE." >&2
  exit 1
fi

# The synced assets are generated files; use the committed game sources.
if [[ -n "$(git -C "$REPO" status --short)" ]]; then
  echo "ERROR: Commit or stash working-tree changes before publishing." >&2
  git -C "$REPO" status --short >&2
  exit 1
fi

fi

"$HERE/sync-games.sh"
# local.properties (made by Android Studio) names this computer's SDK folder, and Gradle prefers it over ANDROID_HOME.
# Where that folder does not exist (Workshed's container, with the Android add-on), set the file aside for the build.
(
  cd "$HERE"
  LP="$HERE/local.properties"
  SDK_DIR="$( [[ -f "$LP" ]] && sed -n 's/^sdk\.dir=//p' "$LP" || true )"
  if [[ -n "$SDK_DIR" && ! -d "$SDK_DIR" && -n "${ANDROID_HOME:-}" ]]; then
    echo "local.properties points at $SDK_DIR, which is not here; building with ANDROID_HOME=$ANDROID_HOME."
    mv "$LP" "$LP.aside"
    trap 'mv "$LP.aside" "$LP"' EXIT
  fi
  # gradle.properties may name this computer's Java (org.gradle.java.home); where that folder is missing, use JAVA_HOME.
  JAVA_ARGS=()
  GRADLE_JAVA="$(sed -n 's/^org\.gradle\.java\.home=//p' gradle.properties 2>/dev/null || true)"
  if [[ -n "$GRADLE_JAVA" && ! -d "$GRADLE_JAVA" && -n "${JAVA_HOME:-}" ]]; then
    echo "gradle.properties names Java at $GRADLE_JAVA, which is not here; using JAVA_HOME=$JAVA_HOME."
    JAVA_ARGS=("-Dorg.gradle.java.home=$JAVA_HOME")
  fi
  ./gradlew "${JAVA_ARGS[@]}" clean assembleDebug
)
APK="$HERE/app/build/outputs/apk/debug/app-debug.apk"
[[ -f "$APK" ]] || { echo "ERROR: Built APK not found: $APK" >&2; exit 1; }

BUILD_CODE="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["elements"][0]["versionCode"])' "$HERE/app/build/outputs/apk/debug/output-metadata.json")"
[[ "$BUILD_CODE" == "$VERSION_CODE" ]] || {
  echo "ERROR: APK versionCode $BUILD_CODE does not match source $VERSION_CODE." >&2
  exit 1
}

if (( BUILD_ONLY )); then
  echo "Built $APK (versionCode $VERSION_CODE, $VERSION_NAME); --build-only, so nothing was published."
  exit 0
fi

NOTES="versionCode: $VERSION_CODE

The newest Alien Arcade Android app (27 games in one app, offline, no ads).
Android $VERSION_NAME. This release is overwritten with each new version — the download link never changes: https://github.com/rchouinard83/games/releases/download/latest/AlienArcade.apk
Install: download the APK, then allow install from this source when Android asks."

NOTES_FILE="$(mktemp)"
trap 'rm -f "$NOTES_FILE"' EXIT
printf '%s\n' "$NOTES" > "$NOTES_FILE"

echo "Publishing Alien Arcade $VERSION_NAME (versionCode $VERSION_CODE)..."
# The asset keeps its file name, so upload a copy named AlienArcade.apk (the app and the permanent link download that
# name; "file#text" would only set a display label). --clobber replaces the old APK in one step, and the notes, which
# the app's update check reads, change only after the new APK is there.
UPLOAD_DIR="$(mktemp -d)"
trap 'rm -f "$NOTES_FILE"; rm -rf "$UPLOAD_DIR"' EXIT
cp "$APK" "$UPLOAD_DIR/AlienArcade.apk"
gh release upload latest "$UPLOAD_DIR/AlienArcade.apk" --repo rchouinard83/games --clobber
gh release edit latest --repo rchouinard83/games --notes-file "$NOTES_FILE" >/dev/null

# Confirm both the updater's version and the exact uploaded APK.
PUBLISHED_CODE="$(gh api repos/rchouinard83/games/releases/latest --jq '.body' | sed -n 's/^versionCode: \([0-9][0-9]*\)$/\1/p' | head -n 1)"
ASSET_SIZE="$(gh api repos/rchouinard83/games/releases/latest --jq '.assets[] | select(.name == "AlienArcade.apk") | .size')"
LOCAL_SIZE="$(python3 -c 'import os,sys; print(os.path.getsize(sys.argv[1]))' "$APK")"
[[ "$PUBLISHED_CODE" == "$VERSION_CODE" && "$ASSET_SIZE" == "$LOCAL_SIZE" ]] || {
  echo "ERROR: Published release verification failed." >&2
  exit 1
}
echo "Published and verified versionCode $VERSION_CODE with AlienArcade.apk ($ASSET_SIZE bytes)."
