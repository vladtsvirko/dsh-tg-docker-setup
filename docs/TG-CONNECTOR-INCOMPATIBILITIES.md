# Telegram connector — DSH 0.2.2-rc.5 compatibility

Prepared by the nightly upstream watch for setup **0.2.2-rc.5-0.0.0**. Baseline: setup 0.2.1-rc.5-0.18.1 (DSH 0.2.1-rc.5); target DSH 0.2.2-rc.5. Telegram connector checked: **0.19.2** (catalog) and **0.24.1** (npm latest).

**Verdict: needs review.** No hard break was found, but the changes below have to be exercised on the new runtime before release.

## Checks

| Version | Check | Result | Evidence |
| --- | --- | --- | --- |
| 0.19.2 | peer `@deepseek-ai/cordis` | pass | `^4.0.1` vs `4.1.0` — target declares ~4.1.0 |
| 0.19.2 | peer `@deepseek-ai/dsh-llm` | pass | `>=0.1.0-rc.6 <0.3.0-0` vs `0.2.2-rc.5` |
| 0.19.2 | peer `@deepseek-ai/dsh-agent` | pass | `>=0.1.0-rc.6 <0.3.0-0` vs `0.2.2-rc.5` |
| 0.19.2 | peer `@deepseek-ai/dsh-session` | pass | `>=0.1.0-rc.6 <0.3.0-0` vs `0.2.2-rc.5` |
| 0.19.2 | client bundle | pass | `./lib/client.js`, `plugins.row.config` glue present |
| 0.19.2 | bundle patch | pass | present |
| 0.19.2 | imported runtime | review | 3 of 3 imported packages changed |
| 0.24.1 | peer `@deepseek-ai/cordis` | pass | `^4.0.1` vs `4.1.0` — target declares ~4.1.0 |
| 0.24.1 | peer `@deepseek-ai/dsh-llm` | pass | `>=0.1.0-rc.6 <0.3.0-0` vs `0.2.2-rc.5` |
| 0.24.1 | peer `@deepseek-ai/dsh-agent` | pass | `>=0.1.0-rc.6 <0.3.0-0` vs `0.2.2-rc.5` |
| 0.24.1 | peer `@deepseek-ai/dsh-session` | pass | `>=0.1.0-rc.6 <0.3.0-0` vs `0.2.2-rc.5` |
| 0.24.1 | client bundle | pass | `./lib/client.js`, `plugins.row.config` glue present |
| 0.24.1 | bundle patch | pass | present |
| 0.24.1 | imported runtime | review | 3 of 3 imported packages changed |

## DSH changes this integration loads

| Package | Files | Runtime | Types | Sample |
| --- | --- | --- | --- | --- |
| `@deepseek-ai/dsh-agent` | 43 | 4 | yes | `lib/index.js`, `lib/types/index.js`, `lib/types/model-selection.js` |
| `@deepseek-ai/dsh-llm` | 63 | 8 | yes | `lib/index.js`, `lib/typert.host.js`, `lib/typert.remote-client.js` |
| `@deepseek-ai/dsh-session` | 47 | 4 | yes | `lib/index.js`, `lib/types/index.js`, `lib/types/known-event-types.js` |

“Files” counts every added, removed or changed file in the published tarball (version-only `package.json` edits are ignored). “Runtime” excludes type declarations and source maps.

## Breaks

None found by these checks.

## Needs review / UAT

- **Model routing has two sources of truth now.** DSH 0.2.2 records a
  `model/selection` session event and gives recorded choices precedence over
  the `agentOptions` the connector passes when it re-creates an agent. The
  connector keeps its own per-topic `bound.model`; after a model switch in the
  Web UI, `/model` can report one route while the next turn uses the recorded
  one. Check bot → Web UI and Web UI → bot. The clean fix is a connector patch
  that uses `agent.model.select()` / `agent.model.current()` instead of
  `agentOptions`.
- `@deepseek-ai/dsh-agent` changed (4 runtime files, public types changed).
  `CreateAgentOptions` dropped the unused `parentAgent`; `session/created` is
  now emitted before `setup`, and `agent/created` after it. Confirm a new
  Telegram session still gets its preset and the Telegram prompt, and that a
  resumed session keeps its recorded preset.
- `@deepseek-ai/dsh-llm` changed (8 runtime files, public types changed). A
  content refusal now ends as `CONTENT_REFUSED` instead of
  `MALFORMED_RESPONSE`; check the bot's error text on a refused turn.
- `@deepseek-ai/dsh-session` changed (4 runtime files, public types changed).
  The log gains `model/selection`, `team/mode` and other team events. The
  connector mirrors only `user/message` and `turn/start`; confirm a session
  with a Web UI model switch still mirrors without duplicate turns.
- The plugin manager replaced `BundleInfo.updatable` with `BundleInfo.update`
  and added the `ManagementError` code `unexpected-package`. The connector does
  not read `updatable`; verify `/plugins` still lists, updates and reports
  failures.
- Search default: on a DeepSeek provider route, 0.2.2 uses Messages search and
  logs `web/deepseek-search-llm-request`; other routes stay on
  `deepseek-search-api`. Run a searching turn from the bot and confirm the
  result and the cost model are what you expect.
- The client plugin manager changed; open the connector's config page, save the
  token once, and confirm the live/reload transition.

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

- **Model switching needs a connector patch.** DSH 0.2.2 makes the recorded
  `model/selection` authoritative over `agentOptions`, while the connector's
  `/model` writes only its own binding. Ship this setup if bot-side model
  switching is the only path in use, or wait for a connector release that
  adopts the agent model API.
- **Plugin catalog lag.** The catalog pins connector `0.19.2` (npm latest
  `0.24.1`) and Penpot `0.4.6` (latest `0.10.4`). Both were checked and pass;
  the DSH bump does not require moving `spec`/`minimum`.

## Before this can ship

- [ ] Read the breaks and UAT notes above; none may be left unexplained.
- [ ] Run `node --test *.test.mjs` and `bash -n setup.sh entrypoint.sh healthcheck.sh scripts/*.sh`.
- [ ] Run the install and update paths in a disposable VM (`setup-vm-test`).
- [ ] Load this plugin on the new runtime and exercise its page or bot commands.
- [ ] Only then tag the prepared version; tags are immutable.

Generated 2026-12-08T00:00:51Z by `scripts/upstream-watch.mjs`. Static checks unless `--deep` ran; see `docs/UPSTREAM-WATCH.md`.
