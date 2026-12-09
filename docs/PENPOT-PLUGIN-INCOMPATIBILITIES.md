# Penpot plugin — DSH 0.2.2-rc.5 compatibility

Prepared by the nightly upstream watch for setup **0.2.2-rc.5-0.1.2**. Baseline: setup 0.2.1-rc.5-0.18.1 (DSH 0.2.1-rc.5); target DSH 0.2.2-rc.5. Penpot plugin checked: **0.4.6** (catalog) and **0.10.4** (npm latest).

**Verdict: needs review.** No hard break was found, but the changes below have to be exercised on the new runtime before release.

## Checks

| Version | Check | Result | Evidence |
| --- | --- | --- | --- |
| 0.4.6 | peer `@deepseek-ai/cordis` | pass | `^4.0.1` vs `4.1.0` — target declares ~4.1.0 |
| 0.4.6 | peer `@deepseek-ai/dsh-tools` | pass | `>=0.1.0-rc.6 <0.3.0-0` vs `0.2.2-rc.5` |
| 0.4.6 | client bundle | pass | `./lib/client.js`, `plugins.row.config` glue present |
| 0.4.6 | bundle patch | pass | present |
| 0.4.6 | imported runtime | review | 1 of 1 imported packages changed |
| 0.10.4 | peer `@deepseek-ai/cordis` | pass | `^4.0.1` vs `4.1.0` — target declares ~4.1.0 |
| 0.10.4 | peer `@deepseek-ai/dsh-tools` | pass | `>=0.1.0-rc.6 <0.3.0-0` vs `0.2.2-rc.5` |
| 0.10.4 | client bundle | pass | `./lib/client.js`, `plugins.row.config` glue present |
| 0.10.4 | bundle patch | pass | present |
| 0.10.4 | imported runtime | review | 1 of 1 imported packages changed |

## DSH changes this integration loads

| Package | Files | Runtime | Types | Sample |
| --- | --- | --- | --- | --- |
| `@deepseek-ai/dsh-tools` | 71 | 17 | yes | `lib/pipeline.js`, `lib/shared-DGx6D7zk.js`, `lib/types/batch.js` |

“Files” counts every added, removed or changed file in the published tarball (version-only `package.json` edits are ignored). “Runtime” excludes type declarations and source maps.

## Breaks

None found by these checks.

## Needs review / UAT

- **The tool pipeline was rewritten under a stable surface.** `defineTool` and
  `ctx.tools.register` keep their shape (registration gained an optional
  options argument), and `defineTool`'s implementation and schema spec are
  unchanged between the two releases, but the dispatcher, batch executor and
  presentation changed. Call
  `penpot_status`, `penpot_teams`, `penpot_file` and one write tool, and check
  streaming and presentation in the Web UI.
- `@deepseek-ai/dsh-tools` changed (17 runtime files, public types changed);
  the plugin imports only `defineTool`, and `@deepseek-ai/schemastery` is its
  own dependency.
- The client plugin manager changed; open the plugin page, save
  `apiUrl`/`token`, then run `penpot_status` from a fresh session.
- Both catalog `0.4.6` and npm latest `0.10.4` were checked; the DSH bump does
  not require moving `spec`/`minimum`.

## Setup-side findings

These are shared by both integrations: `setup.sh` installs the runtime and writes the profile patch before either plugin loads.

| Check | Result | Evidence |
| --- | --- | --- |
| dsh package | pass | 533 files changed: 13 runtime under lib/, 10 under src/, 495 under docs/ (install size) |
| setup CLI surface | pass | `allow-version`, `version-exemptions`, `--accept-risk` and `--dsh-version` are present |
| dsh bin | pass | lib/bin.js |
| cordis range | pass | ~4.0.5 -> ~4.1.0 |
| dsh-plugin-manager package | pass | 93 files changed (14 runtime) |
| dsh-app-boot package | pass | 80 files changed (2 runtime) |
| model route config | pass | agent-default-model exposes provider and model |
| `dsh --version` | pass | 0.2.2-rc.5 |
| `dsh plugin version-exemptions` | pass | answered |

## Upstream releases in range

- `0.2.2-rc.1` (2026-11-04): Improve phone and tablet support with better on-screen keyboard interaction, navigation, and narrow layouts, keeping menus and actions accessible. by @Stevring, @turtle2099, @LegGasai, @EricMoin, @Saafo
- `0.2.2-rc.2` (2026-11-11): Git Worktree supports reviewing changes by branch, commit, and file category, with GitHub reviews, synchronized viewed-file progress, and branch updates directly in DSH. by @LegGasai
- `0.2.2-rc.3` (2026-11-13): Add an experimental DeepSeek chat import plugin to import past conversations from DeepSeek App or its web version into a workspace and continue chatting. by @imccyu
- `0.2.2-rc.4` (2026-11-17): Improve handling of unexpected model responses. by @turtle2099
- `0.2.2-rc.5` (2026-11-18): DeepSeek models use DeepSeek server-side search with no per-search charge; other models default to DeepSeek Search API. by @LegGasai

## Upgrade guides in range

- [`account-notification-fields`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.5/docs/upgrade-guide/v0.2.2-rc.1/account-notification-fields) (0.2.2-rc.1)
- [`account-remote-provider`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.5/docs/upgrade-guide/v0.2.2-rc.1/account-remote-provider) (0.2.2-rc.1)
- [`archive-worktrees`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.5/docs/upgrade-guide/v0.2.2-rc.1/archive-worktrees) (0.2.2-rc.1)
- [`attachment-error-codes`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.5/docs/upgrade-guide/v0.2.2-rc.1/attachment-error-codes) (0.2.2-rc.1)
- [`cua-ax-read-limits`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.5/docs/upgrade-guide/v0.2.2-rc.1/cua-ax-read-limits) (0.2.2-rc.1)
- [`cua-hover-ax-only`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.5/docs/upgrade-guide/v0.2.2-rc.1/cua-hover-ax-only) (0.2.2-rc.1)
- [`cua-native-platform`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.5/docs/upgrade-guide/v0.2.2-rc.1/cua-native-platform) (0.2.2-rc.1)
- [`dsh-doc-skill`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.5/docs/upgrade-guide/v0.2.2-rc.1/dsh-doc-skill) (0.2.2-rc.1)
- [`forge-change-request-overview`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.5/docs/upgrade-guide/v0.2.2-rc.1/forge-change-request-overview) (0.2.2-rc.1)
- [`forge-pinned-diff`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.5/docs/upgrade-guide/v0.2.2-rc.1/forge-pinned-diff) (0.2.2-rc.1)
- [`forge-review-reads`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.5/docs/upgrade-guide/v0.2.2-rc.1/forge-review-reads) (0.2.2-rc.1)
- [`plugin-update-method`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.5/docs/upgrade-guide/v0.2.2-rc.1/plugin-update-method) (0.2.2-rc.1)
- …and 9 more in the upstream `docs/upgrade-guide` tree.

## Decisions

- **Plugin catalog lag.** The catalog pins Penpot `0.4.6` while npm latest is
  `0.10.4`; both pass. A fresh install installs the catalog pin. Deciding to
  move `spec`/`minimum` is a separate release, not a DSH requirement.

## Before this can ship

- [ ] Read the breaks and UAT notes above; none may be left unexplained.
- [ ] Run `node --test *.test.mjs` and `bash -n setup.sh entrypoint.sh healthcheck.sh scripts/*.sh`.
- [ ] Run the install and update paths in a disposable VM (`setup-vm-test`).
- [ ] Load this plugin on the new runtime and exercise its page or bot commands.
- [ ] Only then tag the prepared version; tags are immutable.

Generated 2026-12-08T00:00:51Z by `scripts/upstream-watch.mjs`. Static checks unless `--deep` ran; see `docs/UPSTREAM-WATCH.md`.
