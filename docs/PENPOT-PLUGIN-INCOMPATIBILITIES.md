# Penpot plugin — DSH 0.3.0-rc.1 compatibility

Prepared by the nightly upstream watch for setup **0.3.0-rc.1-0.0.0**. Baseline: setup 0.2.2-rc.5-0.1.2 (DSH 0.2.2-rc.5); target DSH 0.3.0-rc.1. Penpot plugin checked: **0.4.6** (catalog) and **0.10.4** (npm latest).

**Verdict: blocked.** A hard contract check failed, so this integration cannot be assumed to load on the target.

## Checks

| Version | Check | Result | Evidence |
| --- | --- | --- | --- |
| 0.4.6 | peer `@deepseek-ai/cordis` | pass | `^4.0.1` vs `4.2.0` — target declares ~4.2.0 |
| 0.4.6 | peer `@deepseek-ai/dsh-tools` | **fail** | `>=0.1.0-rc.6 <0.3.0-0` vs `0.3.0-rc.1` |
| 0.4.6 | client bundle | pass | `./lib/client.js`, `plugins.row.config` glue present |
| 0.4.6 | bundle patch | pass | present |
| 0.4.6 | imported runtime | review | 1 of 1 imported packages changed |
| 0.10.4 | peer `@deepseek-ai/cordis` | pass | `^4.0.1` vs `4.2.0` — target declares ~4.2.0 |
| 0.10.4 | peer `@deepseek-ai/dsh-tools` | **fail** | `>=0.1.0-rc.6 <0.3.0-0` vs `0.3.0-rc.1` |
| 0.10.4 | client bundle | pass | `./lib/client.js`, `plugins.row.config` glue present |
| 0.10.4 | bundle patch | pass | present |
| 0.10.4 | imported runtime | review | 1 of 1 imported packages changed |

## DSH changes this integration loads

| Package | Files | Runtime | Types | Sample |
| --- | --- | --- | --- | --- |
| `@deepseek-ai/dsh-tools` | 69 | 14 | yes | `lib/shared-DQyaYz78.js`, `lib/shared-DGx6D7zk.js`, `lib/types/batch.js` |

“Files” counts every added, removed or changed file in the published tarball (version-only `package.json` edits are ignored). “Runtime” excludes type declarations and source maps.

## Breaks

- peer `@deepseek-ai/dsh-tools >=0.1.0-rc.6 <0.3.0-0` does not admit 0.3.0-rc.1

## Needs review / UAT

- **The peer range is the hard block.** `dsh-tools` caps DSH at `<0.3.0-0`;
  a Penpot release must widen it to `<0.4.0-0` after UAT.
- The API the plugin uses is still present: `defineTool` is re-exported from
  `dsh-tools/schema`, `ToolsService.register(tool)` takes one argument (the
  0.2.2 optional registration argument was removed), and `ToolDefinition`
  keeps `parameters`, `output.schema` and `execute`. The dispatcher and
  presentation changed; call `penpot_status`, `penpot_teams`, `penpot_file`
  and one write tool.
- The client plugin manager changed; open the plugin page, save
  `apiUrl`/`token`, and run `penpot_status` from a fresh session.
- Both catalog `0.4.6` and npm latest `0.10.4` were checked; neither admits
  0.3.0.

## Setup-side findings

These are shared by both integrations: `setup.sh` installs the runtime and writes the profile patch before either plugin loads.

| Check | Result | Evidence |
| --- | --- | --- |
| dsh package | pass | 440 files changed: 14 runtime under lib/, 3 under src/, 415 under docs/ (install size) |
| setup CLI surface | pass | `allow-version`, `version-exemptions`, `--accept-risk` and `--dsh-version` are present |
| dsh bin | pass | lib/bin.js |
| cordis range | pass | ~4.1.0 -> ~4.2.0 |
| dsh-plugin-manager package | pass | 43 files changed (10 runtime) |
| dsh-app-boot package | pass | 38 files changed (2 runtime) |
| model route config | pass | agent-default-model exposes provider and model |
| `dsh --version` | pass | 0.3.0-rc.1 |
| `dsh plugin version-exemptions` | pass | answered |

## Upstream releases in range

- `0.3.0-rc.1` (2026-12-12): Add a code review page for your related pull requests: view and act on them in one place, open a conversation with the agent inside the page, and open a single change request as a right-sidebar tab. by @LegGasai, @shigma, @imccyu, @turtle2099, @ZiyaZhang

## Decisions

- **Do not merge/tag this setup until a Penpot release widens the range.**
  `0.10.4` is the latest and still caps at `<0.3.0-0`; the setup's `minimum`
  should move only after that release exists.

## Before this can ship

- [ ] Read the breaks and UAT notes above; none may be left unexplained.
- [ ] Run `node --test *.test.mjs` and `bash -n setup.sh entrypoint.sh healthcheck.sh scripts/*.sh`.
- [ ] Run the install and update paths in a disposable VM (`setup-vm-test`).
- [ ] Load this plugin on the new runtime and exercise its page or bot commands.
- [ ] Only then tag the prepared version; tags are immutable.

Generated 2026-12-13T00:00:41Z by `scripts/upstream-watch.mjs`. Static checks unless `--deep` ran; see `docs/UPSTREAM-WATCH.md`.
