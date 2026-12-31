# Telegram connector — DSH 0.4.0-rc.2 compatibility

Prepared for setup **0.4.0-rc.2-0.0.0**. Baseline: setup 0.3.0-rc.2-0.0.1
(DSH 0.3.0-rc.2); target DSH 0.4.0-rc.2. Telegram connector checked:
**0.31.0** (npm `latest`, GitHub tag `v0.31.0`).

**Verdict: compatible.** Peer checks, typecheck, tests, build and disposable-VM
UAT pass.

## Checks

| Check | Result | Evidence |
| --- | --- | --- |
| peer `@deepseek-ai/cordis` | pass | `^4.0.1` admits Cordis `4.3.0` |
| peer `@deepseek-ai/dsh-llm` | pass | `>=0.1.0-rc.6 <0.5.0-0` admits `0.4.0-rc.2` |
| peer `@deepseek-ai/dsh-agent` | pass | same range |
| peer `@deepseek-ai/dsh-session` | pass | same range |
| client bundle | pass | `./lib/client.js`, `plugins.row.config` glue present |
| bundle patch | pass | present |
| imported runtime | pass after release | `@deepseek-ai/dsh-agent`, `dsh-llm`, `dsh-session` moved to `0.4.0-rc.2`; typecheck/tests/build pass |
| setup import | pass | installed by `entrypoint.sh` as latest `dsh-telegram-connector@0.31.0` on DSH 0.4 |

## Changes handled in 0.31.0

- **Workspace environments.** `Workspace.path` and `Workspace.status()` are
  gone in DSH 0.4. The connector reads the default environment through
  `workspaceRegistry.environments`, resolves new-session cwd from its main
  folder, and shows the folder list in workspace cards, dashboards, session
  panels and `/workspaces`. DSH 0.3 keeps the legacy single `path`.
- **Folder management.** The rich workspace card and the system topic's
  `/folders` button interface add an existing directory, make a folder main and
  remove a non-main folder after confirmation; removal never deletes files.
  Unavailable folders are marked, and `/new` refuses with instructions if the
  main folder is unavailable. Admin changes use workspace ids, not titles.
- **Session ownership.** `/sync` walks the workspace's accounted session ids on
  DSH 0.4 rather than matching session cwd; the 0.3 corpus fallback remains.
- **Cordis and agent APIs.** The connector still uses the supported
  `agents.create`/`resume` shapes, `SessionId`, `SessionEvent`, `createUserMessage`
  and `agent/error`. `agent/request-finish` is not consumed by it.
- **Verification.** Against DSH 0.4.0-rc.2 / Cordis 4.3: typecheck, **334 tests
  passed (1 todo)**, build and `npm publish --dry-run`; publish workflow
  succeeded and npm has `0.31.0`.

## VM UAT

- **DSH 0.4.0-rc.2 fresh runtime:** workspace creation through
  `workspaceController.create`, group binding, `/folders`, add-folder,
  make-main and remove-folder all operated on the real
  `data/home/storages/workspace.json` v3 environment. A real `/new` session ran
  with its session directory under the new main folder and was accounted by the
  workspace.
- **0.3.0-rc.2-0.0.1 → 0.4.0-rc.2-0.0.0 setup update:** a workspace and session
  were created on DSH 0.3 through connector 0.31.0; `setup.sh update --to
  v0.4.0-rc.2-0.0.0 --i-know-versions-are-incompatible` snapshotted data/home,
  installed DSH 0.4 and migrated `workspace.json` from domain 2 to the
  environment-based domain 3 while preserving the workspace, session and
  Telegram bindings. The health gate passed and the doctor was clean.
- **Manual UAT remaining:** real Telegram network flows (real bot token), CUA
  tools/approvals, session full-text search display and Chat-mode tool
  isolation on a live deployment.

## Setup-side findings

| Check | Result | Evidence |
| --- | --- | --- |
| dsh package | pass | 245 files changed; Cordis `~4.3.0` |
| setup CLI surface | pass | `allow-version`, `version-exemptions`, `--accept-risk`, `--dsh-version` present |
| dsh bin | pass | `lib/bin.js` |
| dsh-plugin-manager / dsh-app-boot | pass | 62 / 58 files changed |
| model route config | pass | agent-default-model exposes provider and model |
| `dsh --version` | pass | `0.4.0-rc.2` |
| registry doctor | fixed | reads `defaultEnvironmentId` → `tables.environments[].resources` for domain 3 after the first VM run exposed a false missing-directory warning |
| plugin installation | pass | `entrypoint.sh` installed latest connector `0.31.0`; connector mounted and connected in the 0.4 VM |
| update path | pass | snapshot, DSH install, workspace v3 migration, health gate and clean doctor in a disposable VM |

DSH 0.4's `workspace.json` domain 3 is one-way for older runtimes; the setup
snapshots `data/home` before an update and restores it on a failed health gate.
Crossing from the 0.3 setup requires
`--i-know-versions-are-incompatible`.

## Release evidence

- Setup tests: **224 passed** (`node --test *.test.mjs`).
- Syntax: `bash -n setup.sh entrypoint.sh healthcheck.sh scripts/*.sh`.
- Version check: `GITHUB_REF_NAME=v0.4.0-rc.2-0.0.0 node scripts/check-version.mjs`.
- Plugins: `node scripts/plugin-preflight.mjs --remote` — connector `0.31.0`
  and Penpot `0.12.0` exist on npm with matching GitHub tags.
- VM: fresh install (clean doctor; connector `0.31.0` latest install; Penpot
  `0.12.0` and REA component `0.1.2` mounted with their rows enabled) and
  0.3.0-rc.2-0.0.1 → 0.4.0-rc.2-0.0.0 update (workspace v2 → v3 migration,
  preserved bindings/session, clean doctor).

Generated from the nightly upstream watch and finalized with release UAT on
2026-12-31; see `docs/UPSTREAM-WATCH.md`.
