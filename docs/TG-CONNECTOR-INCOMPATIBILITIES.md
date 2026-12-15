# Telegram connector — DSH 0.3.0-rc.2 compatibility

Prepared by the nightly upstream watch for setup **0.3.0-rc.2-0.0.0**. Baseline: setup 0.3.0-rc.1-0.2.2 (DSH 0.3.0-rc.1); target DSH 0.3.0-rc.2. Telegram connector checked: **0.29.0** (catalog).

**Verdict: needs review.** No hard break was found, but the changes below have to be exercised on the new runtime before release.

## Checks

| Check | Result | Evidence |
| --- | --- | --- |
| peer `@deepseek-ai/cordis` | pass | `^4.0.1` vs `4.2.0` — target declares ~4.2.0 |
| peer `@deepseek-ai/dsh-llm` | pass | `>=0.1.0-rc.6 <0.4.0-0` vs `0.3.0-rc.2` |
| peer `@deepseek-ai/dsh-agent` | pass | `>=0.1.0-rc.6 <0.4.0-0` vs `0.3.0-rc.2` |
| peer `@deepseek-ai/dsh-session` | pass | `>=0.1.0-rc.6 <0.4.0-0` vs `0.3.0-rc.2` |
| client bundle | pass | `./lib/client.js`, `plugins.row.config` glue present |
| bundle patch | pass | present |
| imported runtime | review | 3 of 3 imported packages changed |

## DSH changes this integration loads

| Package | Files | Runtime | Types | Sample |
| --- | --- | --- | --- | --- |
| `@deepseek-ai/dsh-agent` | 1 | 0 | no | — |
| `@deepseek-ai/dsh-llm` | 4 | 0 | no | — |
| `@deepseek-ai/dsh-session` | 4 | 0 | no | — |

“Files” counts every added, removed or changed file in the published tarball (version-only `package.json` edits are ignored). “Runtime” excludes type declarations and source maps.

## Breaks

None found by these checks.

## Needs review / UAT

- **Patch RC: no runtime change in the packages this connector imports.**
  `dsh-agent` changed 1 file, `dsh-llm` 4 and `dsh-session` 4 — metadata and
  type declarations only (0 runtime files). Connector `0.29.0` (catalog and npm
  latest) admits `0.3.0-rc.2` with the same ranges.
- rc.2 adds Computer Use configuration to the Plugins page, fixes a startup
  failure from deprecated `agents` configuration in legacy profiles, and fixes
  Session panel expansion. None of these touch the connector's row.
- Connector `0.29.0` is the widget-first `/start` Home with a rich-card
  fallback. UAT on rc.2: `/start` (widget and forced rich fallback), navigation
  into a detail card, `/model`, `/plugins`, and a `present` delivery.
- The client plugin manager changed; click through the connector's config page.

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

- **This setup patch can ship without a plugin release.** Connector `0.29.0`
  (catalog and npm latest) and Penpot `0.11.0` both admit rc.2.
- The rc.2 Computer Use guide (`cua-native-cleanup`) applies only to source
  builds of the old experimental packages, which this deployment does not do.

## Before this can ship

- [ ] Read the breaks and UAT notes above; none may be left unexplained.
- [ ] Run `node --test *.test.mjs` and `bash -n setup.sh entrypoint.sh healthcheck.sh scripts/*.sh`.
- [ ] Run the install and update paths in a disposable VM (`setup-vm-test`).
- [ ] Load this plugin on the new runtime and exercise its page or bot commands.
- [ ] Only then tag the prepared version; tags are immutable.

Generated 2026-12-15T11:07:26Z by `scripts/upstream-watch.mjs`. Static checks unless `--deep` ran; see `docs/UPSTREAM-WATCH.md`.
