---
name: alien-arcade-android-release
description: "Build and publish Alien Arcade Android APK updates. Use for Android release versionCode bumps, publish-apk.sh, sync-games.sh, three-digit versioning, replacing the latest GitHub release APK, or debugging why the Android auto-update prompt did not appear."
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

## Assistant and owner handoff

The coding assistant can inspect and edit release metadata and scripts in the repository. It can also run the publishing command when the workspace provides shell/command execution. If it cannot run commands, it gives the owner the exact command and the files to commit.

- **Assistant:** finish and test the source changes; update `AndroidApp/app/build.gradle.kts` and `UPDATE-CHECKER.md`; commit and push the intended release files when git access is available; then run `bash AndroidApp/publish-apk.sh` if shell and authenticated GitHub CLI access are available.
- **Owner:** ensure the repository changes have been committed and pushed, ensure GitHub CLI is installed and authenticated (`gh auth login`), and run the publishing command from the repository root if the assistant cannot run it.
- **Required external access:** GitHub CLI authentication, access to `rchouinard83/games`, a committed clean working tree, Java/Android SDK/Gradle prerequisites, and Python 3 plus `rsync` are required for the script. The assistant must not invent these or ask the owner to paste credentials.

A git push updates the source but does **not** update the APK. Do not say the new APK is live until the publishing script succeeds and verifies the remote release.

## Release procedure

**Publishing command:** from the repository root, run:

```bash
bash AndroidApp/publish-apk.sh
```

The script checks GitHub CLI authentication, reads and validates the Android version, requires a committed clean working tree, syncs game assets, builds the debug APK, replaces `AlienArcade.apk` on the existing `latest` release, writes the new release notes, and verifies the published version and APK.

1. Inspect the current `latest` release body and `AlienArcade.apk` asset. Find the installed/source `versionCode` and choose a strictly larger integer.
2. Keep Android `versionCode` as a monotonically increasing integer, starting in the three-digit range (`100`, `101`, `102`, ...). Increment it on every published APK. Keep `versionName` in `MAJOR.MINOR.PATCH` form and bump its patch for routine updates.
3. Make version metadata consistent in `AndroidApp/app/build.gradle.kts` and `UPDATE-CHECKER.md`. Keep the game version in `VERSIONS` and the game's HTML metadata consistent as well.
4. Commit the release files and push them before publishing. `publish-apk.sh` refuses to build while the working tree has uncommitted changes, so uncommitted game edits are never silently included. Stage only release files, never use a blanket `git add -A`, and do not include generated APK or synced-asset files.
5. From the repository root, run `bash AndroidApp/publish-apk.sh`. The script runs `AndroidApp/sync-games.sh`, then `./gradlew clean assembleDebug` from `AndroidApp/`; this project currently distributes the debug APK. Do not run the Gradle commands from the wrong directory.
6. Confirm authentication without displaying credentials: the script uses `gh auth status` and repository access checks. If authentication is unavailable, stop before the remote release mutation. Keep the built APK and ask the user to authenticate the local CLI; never ask them to share a password or token, and never upload only notes or only an APK.
7. The script publishes to the existing `latest` release, preserving the permanent `https://github.com/rchouinard83/games/releases/download/latest/AlienArcade.apk` URL and install guidance. It deletes the old asset before uploading the new one so the updater does not prompt early.
8. If using the signed-in GitHub release editor instead, do not delete the old `AlienArcade.apk` and upload a same-named file in the same save. First save the old-asset deletion with the release body still at the old code. Then attach the new APK as `AlienArcade.apk`, update the body to include the exact parseable line `versionCode: N`, and save.
9. The script re-reads the remote release and verifies the new `versionCode` and matching `AlienArcade.apk` asset. Only report the update is live after that verification succeeds. An installed app prompts on launch only when remote code is greater than its installed `BuildConfig.VERSION_CODE`.

## No-prompt diagnosis

The updater silently ignores network/API failures and only shows the dialog when the `versionCode: N` parsed from the latest release body is greater than the installed app's integer code. Compare those values first. Pushing source, changing `versionName`, or building a local APK does not alter the GitHub release asset or release notes.
