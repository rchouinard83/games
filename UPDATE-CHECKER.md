# Alien Arcade — Update Checker Documentation

## Overview

The Alien Arcade app now includes a **launch-time update checker** that silently verifies whether a newer version is available on GitHub and offers to download it when one exists.

## How It Works

1. **App Launch**: When the user opens Alien Arcade, the WebView loads the launcher instantly (no blocking on network).

2. **Background Check**: After the UI is ready, a background thread starts fetching the latest release from GitHub:
   ```
   https://api.github.com/repos/rchouinard83/games/releases/latest
   ```

3. **Version Comparison**: The release notes must contain a line like:
   ```
   versionCode: 2
   ```
   The app parses this number and compares it with the installed `BuildConfig.VERSION_CODE`.

4. **Update Dialog**: If the remote version code is **higher** than the installed version, an AlertDialog appears:
   > **Alien Arcade update**  
   > A newer version is available. Download it to update — your best scores are kept.  
   > [Download] [Not now]

5. **Download Flow**: Tapping "Download" opens the permanent APK link in the browser:
   ```
   https://github.com/rchouinard83/games/releases/download/latest/AlienArcade.apk
   ```
   The browser handles the download, and Android installs over the top (scores and settings survive).

## Release Process

### For Each New Version

1. **Bump the version** in `AndroidApp/app/build.gradle.kts`:
   ```kotlin
   versionCode = 101  // start at 100; increment for every release (102, 103, ...)
   versionName = "0.1.7"  // MAJOR.MINOR.PATCH; bump PATCH for routine updates
   ```
   Keep `versionName` in three-part `MAJOR.MINOR.PATCH` form. `versionCode` must
   still increase monotonically because Android and the update checker compare it.

2. **Build and publish the APK**:
   ```bash
   cd ~/Documents/VSCode-Repo/games
   bash AndroidApp/publish-apk.sh
   ```
   This syncs the games, builds `app-debug.apk`, replaces the GitHub asset,
   updates the release notes, and verifies the published release. It requires
   the authenticated GitHub CLI (`gh`) and a committed, clean working tree.
   To build without publishing, run `bash AndroidApp/sync-games.sh` followed by
   `cd AndroidApp && ./gradlew clean assembleDebug`.

3. **Or upload to GitHub Release manually**:
   - Go to: https://github.com/rchouinard83/games/releases/edit/latest
   - Replace the existing `AlienArcade.apk` with `app/build/outputs/apk/debug/app-debug.apk` renamed to `AlienArcade.apk`
   - **Update the release notes** to include the new version code:
     ```
   versionCode: 101
     
     The newest Alien Arcade Android app (27 games in one app, offline, no ads).
     ...
     ```

4. **Done!** All installed apps will prompt for the update on next launch.

### Current Release Notes Format

The `latest` release must always have this structure:

```markdown
versionCode: N

The newest Alien Arcade Android app (27 games in one app, offline, no ads).
Android MAJOR.MINOR.PATCH. This release is overwritten with each new version — the download link never changes: https://github.com/rchouinard83/games/releases/download/latest/AlienArcade.apk
Install: download the APK, then allow install from this source when Android asks.
```

The **critical line** is `versionCode: N` — the checker regex-matches this exact format.

## Error Handling

The update check is **silent on any failure**:
- No internet connection
- GitHub API rate limit reached
- Network timeout (8 seconds)
- Malformed response

In all cases, the app simply continues normally with no errors or warnings. This ensures users never see "update failed" messages — it either works or stays silent.

## Technical Details

### MainActivity.kt Methods

- **`checkForUpdate()`**: Called at the end of `onCreate()`. Runs in a background thread, fetches the API, parses the version code, and compares.

- **`offerUpdate()`**: Shows the AlertDialog when an update is available. Handles the Download button click.

### Constants

```kotlin
LATEST_RELEASE_API = "https://api.github.com/repos/rchouinard83/games/releases/latest"
LATEST_APK_URL = "https://github.com/rchouinard83/games/releases/download/latest/AlienArcade.apk"
```

### Build Configuration

`build.gradle.kts` must have:
```kotlin
buildFeatures {
    buildConfig = true  // Required for BuildConfig.VERSION_CODE
}
```

AGP 8 no longer generates `BuildConfig` by default — this must be explicitly enabled.

## Testing

To test the update checker:

1. Edit the `latest` release on GitHub
2. Set the release notes to a `versionCode` higher than the installed app's code (for example, `101` for an installed build at `100`)
3. Relaunch the app on your phone
4. The update dialog should appear after a few seconds

To reset, set the release notes back to the installed app's `versionCode` (for example, `100`).

## Current Version

- Android source version: `0.2.8` (`versionCode = 112`)
- The next GitHub `latest` release must use `versionCode: 112` in its notes and attach the matching APK when this build is published.
- The update checker is implemented, and `BuildConfig` generation is enabled.

## Future Enhancements (Optional)

- Auto-update via Play Store (requires signing with a release keystore)
- Dismissible dialog with "Don't ask again" checkbox
- Show changelog or version history in the dialog
- Background update checking (periodic, not just on launch)
- Fallback to browser download if APK install fails

## Troubleshooting

**Dialog doesn't appear?**
- Check the release notes have `versionCode: N` on its own line
- Verify the number is higher than the installed version:
  ```bash
  adb shell dumpsys package com.pantherstudios.arcade | grep versionCode
  ```
- Check network connectivity on the phone

**Update fails?**
- Ensure the APK filename is exactly `AlienArcade.apk` (case-sensitive)
- Verify the download link works in a browser
- Check Android's "Install unknown apps" permission is granted for the browser

**App crashes on launch?**
- Check logcat:
  ```bash
  adb logcat -d | grep -i "FATAL\|AndroidRuntime"
  ```
- Ensure `buildFeatures { buildConfig = true }` is set in `build.gradle.kts`
- Rebuild clean: `./gradlew clean assembleDebug`

## Summary

The update checker is **production-ready** and **non-intrusive**. Users only see it when a new version is actually available, and the silent failure mode ensures the app never breaks if GitHub is unreachable. The permanent download link means users always get the latest version without maintaining multiple URLs.