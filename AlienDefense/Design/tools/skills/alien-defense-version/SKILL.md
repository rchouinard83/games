---
name: alien-defense-version
description: Bump the displayed patch version when making changes in the Alien Defense project.
---

For each completed batch of project changes, increment the last number of the version displayed by `#gameVersion` in the root `Alien-Defense.html` exactly once. Keep the first two numbers unless the user explicitly requests a major or minor bump. For example, `v1.0.1` becomes `v1.0.2`.

Use the version already in the working file as the baseline. Verify the updated label and include the new version in the handoff. Read-only work does not trigger a bump. The `AlienDefense/` backup is read-only.
