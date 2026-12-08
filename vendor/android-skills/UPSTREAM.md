# Vendored Android skills

This directory is a pinned, flattened copy of Google's official Android skills:

- Upstream: <https://github.com/android/skills>
- Commit: `34c494c3338b336e14c8b7af7f64da7c119a7884` (2026-12-04, "Bump plugin version to v1.0.25")
- License: Apache License 2.0 — see `LICENSE.txt` (also copied into every skill directory)
- Skills: 42

## Why vendored

The setup installs them into `data/home/skills/` alongside the curated skills, so a DSH
deployment has Google's task procedures without running `android skills add` or the
Android CLI. Installation is deterministic and works offline.

Upstream stores skills under domain directories (for example
`jetpack-compose/adaptive/SKILL.md`); DSH discovers skills one level deep, so this copy
is flattened to `<name>/SKILL.md`, where `<name>` is the frontmatter name (identical to
the upstream directory name).

## Updating

Pick a new upstream commit, then replace this directory and update the commit above:

```sh
sha=<commit>
tmp="$(mktemp -d)"
curl -sL "https://codeload.github.com/android/skills/tar.gz/$sha" | tar -xz -C "$tmp" --strip-components=1
# flatten every */SKILL.md into vendor/android-skills/<name>/, copy LICENSE.txt, and
# skip .agents, .claude-plugin, .codex-plugin and .github.
```

Keep the frontmatter name equal to the directory name, keep the Apache license file in
each skill, and re-run `node --test skills.test.mjs`.

## Skill map

| Skill | Upstream path |
|---|---|
| `adaptive` | `jetpack-compose/adaptive` |
| `agp-9-upgrade` | `build-system/agp/agp-9-upgrade` |
| `android-cli` | `devtools/android-cli` |
| `android-for-cars-parked-apps` | `cars/android-for-cars-parked-apps` |
| `android-intent-security` | `security/android-intent-security` |
| `android-jni-security` | `security/android-jni-security` |
| `android-permissions-security` | `security/android-permissions-security` |
| `android-profiler` | `profilers/android-profiler` |
| `anr-audit-and-fix` | `performance/anr-audit-and-fix` |
| `appfunctions` | `device-ai/appfunctions` |
| `camerax` | `camera/camerax` |
| `credential-holder` | `identity/digital-credentials/credential-holder` |
| `credential-issuer` | `identity/digital-credentials/credential-issuer` |
| `credential-verifier` | `identity/digital-credentials/credential-verifier` |
| `display-glasses-with-jetpack-compose-glimmer` | `xr/display-glasses-with-jetpack-compose-glimmer` |
| `edge-to-edge` | `system/edge-to-edge` |
| `engage-sdk-integration` | `play/engage-sdk-integration` |
| `glance-appwidget-updates-and-memory` | `system/glance-appwidget-updates-and-memory` |
| `glance-canonical-layouts` | `system/glance-canonical-layouts` |
| `ink-app-builder` | `jetpack-compose/ink/ink-app-builder` |
| `ink-custom-brush-builder` | `jetpack-compose/ink/ink-custom-brush-builder` |
| `ios-to-android` | `migration/ios-to-android` |
| `jetpack-compose-performance` | `jetpack-compose/jetpack-compose-performance` |
| `leanback-to-compose-tv-migration` | `tv/leanback-to-compose-tv-migration` |
| `litert-lm` | `device-ai/litert/litert-lm` |
| `litert-runtime` | `device-ai/litert/litert-runtime` |
| `media3-cast-integration` | `media/media3-cast-integration` |
| `migrate-xml-views-to-jetpack-compose` | `jetpack-compose/migration/migrate-xml-views-to-jetpack-compose` |
| `ml-kit-genai-prompt-api` | `device-ai/ml-kit-genai-prompt-api` |
| `mlkit-agent-api` | `device-ai/mlkit-agent-api` |
| `navigation-3` | `navigation/navigation-3` |
| `navigation-event` | `navigation/navigation-event` |
| `phone-number-verification` | `identity/digital-credentials/phone-number-verification` |
| `play-billing-library-version-upgrade` | `play/play-billing-library-version-upgrade` |
| `play-policy-insights` | `play/play-policy-insights` |
| `projected-hardware` | `xr/projected-hardware` |
| `r8-analyzer` | `performance/r8-analyzer` |
| `restore-credentials` | `identity/restore-credentials` |
| `testing-setup` | `testing/testing-setup` |
| `verified-email` | `identity/verified-email` |
| `wear-compose-m3` | `wear/wear-compose-m3` |
| `wear-widgets` | `wear/wear-widgets` |
