# Penpot plugin — DSH 0.4.0-rc.2 compatibility

Prepared for setup **0.4.0-rc.2-0.0.0**. Baseline: setup 0.3.0-rc.2-0.0.1
(DSH 0.3.0-rc.2); target DSH 0.4.0-rc.2. Penpot plugin checked:
**0.12.0** (npm `latest`, GitHub tag `v0.12.0`).

**Verdict: compatible.** Peer checks, typecheck, tests, build and VM mount pass.

## Checks

| Check | Result | Evidence |
| --- | --- | --- |
| peer `@deepseek-ai/cordis` | pass | `^4.0.1` admits Cordis `4.3.0` |
| peer `@deepseek-ai/dsh-tools` | pass | `>=0.1.0-rc.6 <0.5.0-0` admits `0.4.0-rc.2` |
| client bundle | pass | `./lib/client.js`, `plugins.row.config` glue present |
| bundle patch | pass | present |
| imported runtime | pass after release | `dsh-tools` `0.4.0-rc.2` typecheck/tests/build; 47 tests pass |
| setup import | pass | installed by `entrypoint.sh` / `dsh plugin` as `dsh-penpot-plugin@0.12.0` on DSH 0.4 |

## Changes handled in 0.12.0

- The `dsh-tools` peer range widens to `<0.5.0-0` and the plugin is tested
  against DSH `0.4.0-rc.2` with Cordis `4.3.0`.
- `defineTool` (`DefineToolOptions<S, O>`), `ToolsService.register(tool)` and
  `ToolRunContext.signal` keep the same shapes; cancellation and the Penpot HTTP
  RPC code need no change.
- The removed `dsh-agent-tool-presentation` selector is not referenced.
- Verification: typecheck, **47 tests pass**, build and
  `npm publish --dry-run`; publish workflow succeeded and npm has `0.12.0`.

## VM UAT

- DSH 0.4.0-rc.2 setup VM: `dsh-penpot-plugin@0.12.0` installed and its row was
  enabled by `entrypoint.sh`; the profile booted, `dsh.service` and
  `dsh-updater.service` stayed active, and no plugin activation error appeared.
  The Penpot API was unconfigured, as in the 0.11.0 VM mount.
- Full integration with a live Penpot API (read/write tools, `penpot_native_png`,
  cancellation, Standard vs PTC/`run_code`, Chat mode) remains the manual UAT
  step; it does not depend on DSH 0.4 API changes.

## Setup-side findings

| Check | Result | Evidence |
| --- | --- | --- |
| dsh package | pass | 245 files changed; Cordis `~4.3.0` |
| setup CLI surface | pass | `allow-version`, `version-exemptions`, `--accept-risk`, `--dsh-version` present |
| dsh bin | pass | `lib/bin.js` |
| dsh-plugin-manager / dsh-app-boot | pass | 62 / 58 files changed |
| model route config | pass | agent-default-model exposes provider and model |
| `dsh --version` | pass | `0.4.0-rc.2` |
| plugin installation | pass | latest `dsh-penpot-plugin@0.12.0` installed and enabled in the fresh VM |
| registry doctor | fixed | shared workspace check now reads DSH 0.4 domain 3 environments |
| update path | pass | 0.3.0-rc.2-0.0.1 → 0.4.0-rc.2-0.0.0 VM update migrated workspace data; Penpot is independent of that migration |

## Release evidence

- Setup tests: **224 passed**; syntax, version and remote plugin preflight pass.
- VM: fresh install with DSH `0.4.0-rc.2`, Penpot `0.12.0` enabled; clean doctor
  before the mount checks, both services active. The shared registry doctor
  fix was validated by the update VM's migrated v3 workspace.

Generated from the nightly upstream watch and finalized with release UAT on
2026-12-31; see `docs/UPSTREAM-WATCH.md`.
