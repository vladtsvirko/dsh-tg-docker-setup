# Penpot plugin — DSH 0.3.0-rc.1 compatibility

Prepared by the nightly upstream watch for setup **0.3.0-rc.1-0.2.0**. Baseline: setup 0.2.2-rc.5-0.1.2 (DSH 0.2.2-rc.5); target DSH 0.3.0-rc.1. Penpot plugin checked: **0.11.0** (catalog).

**Verdict: needs review.** No hard break was found, but the changes below have to be exercised on the new runtime before release.

## Checks

| Check | Result | Evidence |
| --- | --- | --- |
| peer `@deepseek-ai/cordis` | pass | `^4.0.1` vs `4.2.0` — target declares ~4.2.0 |
| peer `@deepseek-ai/dsh-tools` | pass | `>=0.1.0-rc.6 <0.4.0-0` vs `0.3.0-rc.1` |
| client bundle | pass | `./lib/client.js`, `plugins.row.config` glue present |
| bundle patch | pass | present |
| imported runtime | review | 1 of 1 imported packages changed |

## DSH changes this integration loads

| Package | Files | Runtime | Types | Sample |
| --- | --- | --- | --- | --- |
| `@deepseek-ai/dsh-tools` | 69 | 14 | yes | `lib/shared-DQyaYz78.js`, `lib/shared-DGx6D7zk.js`, `lib/types/batch.js` |

“Files” counts every added, removed or changed file in the published tarball (version-only `package.json` edits are ignored). “Runtime” excludes type declarations and source maps.

## Breaks

None found by these checks.

## Needs review / UAT

- **Peer range now admits 0.3.0 (Penpot 0.11.0).** VM UAT: installed 0.11.0
  into a fresh DSH 0.3.0 profile; the `dsh-penpot` row composed and the service
  stayed healthy with the API unconfigured.
- `defineTool` is still exported from `dsh-tools/schema`,
  `ctx.tools.register(tool)` keeps its one-argument form, and `ToolDefinition`
  keeps `parameters`, `output.schema` and `execute`. The dispatcher and
  presentation changed; call the tools against a live Penpot.
- The client plugin manager changed; open the page, save `apiUrl`/`token`, and
  run `penpot_status` from a fresh session.
- Catalog and npm latest are both `0.11.0`; Penpot `2.18.6`.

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

- **Ship Penpot 0.11.0 with this setup.** The VM mount is green; the remaining
  UAT is a live Penpot RPC run.

## Before this can ship

- [ ] Read the breaks and UAT notes above; none may be left unexplained.
- [ ] Run `node --test *.test.mjs` and `bash -n setup.sh entrypoint.sh healthcheck.sh scripts/*.sh`.
- [ ] Run the install and update paths in a disposable VM (`setup-vm-test`).
- [ ] Load this plugin on the new runtime and exercise its page or bot commands.
- [ ] Only then tag the prepared version; tags are immutable.

Generated 2026-12-13T08:52:40Z by `scripts/upstream-watch.mjs`. Static checks unless `--deep` ran; see `docs/UPSTREAM-WATCH.md`.
