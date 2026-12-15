# Penpot plugin — DSH 0.3.0-rc.2 compatibility

Prepared by the nightly upstream watch for setup **0.3.0-rc.2-0.0.1**. Baseline: setup 0.3.0-rc.1-0.2.2 (DSH 0.3.0-rc.1); target DSH 0.3.0-rc.2. Penpot plugin checked: **0.11.0** (catalog).

**Verdict: needs review.** No hard break was found, but the changes below have to be exercised on the new runtime before release.

## Checks

| Check | Result | Evidence |
| --- | --- | --- |
| peer `@deepseek-ai/cordis` | pass | `^4.0.1` vs `4.2.0` — target declares ~4.2.0 |
| peer `@deepseek-ai/dsh-tools` | pass | `>=0.1.0-rc.6 <0.4.0-0` vs `0.3.0-rc.2` |
| client bundle | pass | `./lib/client.js`, `plugins.row.config` glue present |
| bundle patch | pass | present |
| imported runtime | review | 1 of 1 imported packages changed |

## DSH changes this integration loads

| Package | Files | Runtime | Types | Sample |
| --- | --- | --- | --- | --- |
| `@deepseek-ai/dsh-tools` | 6 | 0 | yes | — |

“Files” counts every added, removed or changed file in the published tarball (version-only `package.json` edits are ignored). “Runtime” excludes type declarations and source maps.

## Breaks

None found by these checks.

## Needs review / UAT

- **Patch RC: `dsh-tools` changed in metadata/types only (0 runtime files).**
  The `0.11.0` peer range passes rc.2.
- rc.2 changes Computer Use and Session panel behaviour, not the tool
  registry. Call `penpot_status`, `penpot_teams`, `penpot_file` and one write
  tool against a live Penpot to confirm.
- The client plugin manager changed; open the plugin page, save
  `apiUrl`/`token`, and run `penpot_status` from a fresh session.

## Setup-side findings

These are shared by both integrations: `setup.sh` installs the runtime and writes the profile patch before either plugin loads.

| Check | Result | Evidence |
| --- | --- | --- |
| dsh package | pass | 112 files changed: 0 runtime under lib/, 108 under docs/ (install size) |
| setup CLI surface | pass | `allow-version`, `version-exemptions`, `--accept-risk` and `--dsh-version` are present |
| dsh bin | pass | lib/bin.js |
| cordis range | pass | ~4.2.0 (unchanged) |
| dsh-plugin-manager package | pass | 4 files changed (0 runtime) |
| dsh-app-boot package | pass | 12 files changed (1 runtime) |
| model route config | pass | agent-default-model exposes provider and model |
| `dsh --version` | pass | 0.3.0-rc.2 |
| `dsh plugin version-exemptions` | pass | answered |

## Upstream releases in range

- `0.3.0-rc.2` (2026-12-14): Enable Computer Use from Built-in plugin configuration in the Plugins page. by @CreatixChu, @Tuyixiang, @Dudu-0223, @he-yufeng

## Upgrade guides in range

- [`cua-native-cleanup`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.3.0-rc.2/docs/upgrade-guide/v0.3.0-rc.2/cua-native-cleanup) (0.3.0-rc.2)

## Decisions

- **No Penpot release is required by this DSH patch.** `0.11.0` already admits
  rc.2; ship it unchanged.

## Before this can ship

- [ ] Read the breaks and UAT notes above; none may be left unexplained.
- [ ] Run `node --test *.test.mjs` and `bash -n setup.sh entrypoint.sh healthcheck.sh scripts/*.sh`.
- [ ] Run the install and update paths in a disposable VM (`setup-vm-test`).
- [ ] Load this plugin on the new runtime and exercise its page or bot commands.
- [ ] Only then tag the prepared version; tags are immutable.

Generated 2026-12-15T11:07:26Z by `scripts/upstream-watch.mjs`. Static checks unless `--deep` ran; see `docs/UPSTREAM-WATCH.md`.
