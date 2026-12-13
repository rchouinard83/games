---
name: alien-arcade-android-release
description: "Build and publish Alien Arcade Android APK updates. Use for Android release versionCode bumps, three-digit versioning, syncing bundled games, replacing the latest GitHub release APK, or debugging why the Android auto-update prompt did not appear."
user-invocable: true
---

# Alien Arcade Android Release

Use this workflow for a complete Android update. A Git push alone does not publish an APK: the app checks the GitHub `latest` release notes and downloads its attached `AlienArcade.apk`.

## Safety and authorization

- Work in the `games` repository. Check `git status --short` first and preserve unrelated user changes.
- Stage only files for this release. Never use a blanket `git add -A`.
- Do not print, request, commit, or expose access tokens. Use an already-authenticated local GitHub CLI/API session.
- Do not claim a release was published unless the release API confirms both the expected `versionCode` and matching APK asset.
- If release authentication is unavailable, stop before the remote release mutation. Keep the built APK and ask the user to sign in directly through the GitHub page or authenticate the local CLI; never ask them to share a password or token, and never upload only notes or only an APK.

## Release procedure

1. Inspect the current `latest` release body and `AlienArcade.apk` asset. Find the installed/source `versionCode` and choose a strictly larger integer.
2. Keep Android `versionCode` as a monotonically increasing integer, starting in the three-digit range (`100`, `101`, `102`, ...). Increment it on every published APK. Keep `versionName` in `MAJOR.MINOR.PATCH` form and bump its patch for routine updates.
3. Make version metadata consistent in `AndroidApp/app/build.gradle.kts` and `UPDATE-CHECKER.md`. Ensure the release notes contain the exact parseable line `versionCode: N`.
4. Build from a clean committed snapshot so uncommitted game edits are not silently included. In that snapshot, run `AndroidApp/sync-games.sh`, then `./gradlew clean assembleDebug` from `AndroidApp/` (this project currently distributes the debug APK). Verify `output-metadata.json`, expected game assets inside the APK, and that the signing identity is compatible with the currently published APK before replacing it.
5. Confirm authentication without displaying credentials: use `gh auth status` for CLI/API, or verify the browser is signed in to GitHub. If neither is authenticated, do not attempt upload; ask the user to sign in directly, then continue.
6. Update the existing `latest` release: upload the matching APK as `AlienArcade.apk` and set release notes to the new `versionCode`, preserving the permanent download URL and install guidance. Use authenticated `gh` commands when available; otherwise use the signed-in GitHub release editor and its **Attach binaries** area.
	- In the GitHub editor, do not delete the old `AlienArcade.apk` and upload a same-named file in the same save; GitHub can reject the duplicate name before applying the deletion. First save the old-asset deletion with the release body still at the old code. Then reopen the editor, attach the new APK as `AlienArcade.apk`, update the body to the new code, and save. This keeps the updater from prompting during the brief asset replacement window.
7. Re-read the remote release and verify its body says the new code and its asset is named `AlienArcade.apk` with the expected upload. Only then report the update is live. A vN install prompts on launch only when remote code is greater than its installed `BuildConfig.VERSION_CODE`.

## No-prompt diagnosis

The updater silently ignores network/API failures and only shows the dialog when the `versionCode: N` parsed from the latest release body is greater than the installed app's integer code. Compare those values first. Pushing source, changing `versionName`, or building a local APK does not alter the GitHub release asset or release notes.
