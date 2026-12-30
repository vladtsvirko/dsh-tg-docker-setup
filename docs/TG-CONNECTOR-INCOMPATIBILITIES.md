# Telegram connector — DSH 0.4.0-rc.2 compatibility

Prepared by the nightly upstream watch for setup **0.4.0-rc.2-0.0.0**. Baseline: setup 0.3.0-rc.2-0.0.1 (DSH 0.3.0-rc.2); target DSH 0.4.0-rc.2. Telegram connector checked: **0.30.0** (catalog).

**Verdict: blocked.** A hard contract check failed, so this integration cannot be assumed to load on the target.

## Checks

| Check | Result | Evidence |
| --- | --- | --- |
| peer `@deepseek-ai/cordis` | pass | `^4.0.1` vs `4.3.0` — target declares ~4.3.0 |
| peer `@deepseek-ai/dsh-llm` | **fail** | `>=0.1.0-rc.6 <0.4.0-0` vs `0.4.0-rc.2` |
| peer `@deepseek-ai/dsh-agent` | **fail** | `>=0.1.0-rc.6 <0.4.0-0` vs `0.4.0-rc.2` |
| peer `@deepseek-ai/dsh-session` | **fail** | `>=0.1.0-rc.6 <0.4.0-0` vs `0.4.0-rc.2` |
| client bundle | pass | `./lib/client.js`, `plugins.row.config` glue present |
| bundle patch | pass | present |
| imported runtime | review | 3 of 3 imported packages changed |

## DSH changes this integration loads

| Package | Files | Runtime | Types | Sample |
| --- | --- | --- | --- | --- |
| `@deepseek-ai/dsh-agent` | 40 | 7 | yes | `lib/index.js`, `lib/types/archive-admission.js`, `lib/types/consumed-work.js` |
| `@deepseek-ai/dsh-llm` | 59 | 12 | yes | `lib/types/output-cap.js`, `lib/index.js`, `lib/typert.host.js` |
| `@deepseek-ai/dsh-session` | 45 | 10 | yes | `lib/types/retired-events.js`, `lib/index.js`, `lib/types/fork.js` |

“Files” counts every added, removed or changed file in the published tarball (version-only `package.json` edits are ignored). “Runtime” excludes type declarations and source maps.

## Breaks

- peer `@deepseek-ai/dsh-llm >=0.1.0-rc.6 <0.4.0-0` does not admit 0.4.0-rc.2
- peer `@deepseek-ai/dsh-agent >=0.1.0-rc.6 <0.4.0-0` does not admit 0.4.0-rc.2
- peer `@deepseek-ai/dsh-session >=0.1.0-rc.6 <0.4.0-0` does not admit 0.4.0-rc.2

## Needs review / UAT

- **Hard blocker: peer ranges.** Connector `0.30.0` declares `dsh-llm`,
  `dsh-agent` and `dsh-session` `>=0.1.0-rc.6 <0.4.0-0`; `0.4.0-rc.2` is
  outside that range, so no current connector release admits 0.4. This setup
  release cannot be tagged until a connector release widens the ranges and is
  published; the setup `minimum` moves with it. Target Cordis is `~4.3.0`; the
  connector's `^4.0.1` peer admits it, but its dev dependency/typecheck must
  move to 4.3.
- **API review against the 0.4.0-rc.2 tarballs:** `Agent`/`AgentHandle`,
  `agents.create`/`resume`/`createFromData`, `createUserMessage`, `SessionId`,
  `SessionEvent` and the `agent/error` event are still present; the connector's
  `create({sessionId, meta, agentOptions, setup})` and
  `resume({resumeSessionId, agentOptions, setup})` shapes remain valid.
  `agent/request-error` is replaced by `agent/request-finish`, which the
  connector does not listen to; `agentCarrier` and `AgentLoop.create` are not
  used; `cordis-event-options` removes only the boolean `prepend` shorthand
  (the connector passes no options); `cordis-associate-colon` still supports
  legacy `.` keys and the connector uses no dotted service keys. A
  typecheck/test/build against 0.4.0-rc.2 is still required in the connector
  release.
- **Code incompatibility the static checks miss — workspaces.** 0.4's
  `workspace-environment` guide removes `Workspace.path` and
  `Workspace.status()` in favour of an environment listing the workspace's
  directories; multi-folder workspaces also bring `workspace-identity-by-id`
  and `workspace-client-environments`, and `workspace/session-stop` now takes a
  list of Session ids. The connector reads and persists `workspace.path` for
  agent cwd, workspace cards, `/workspace`, `/sync` and bindings, so it needs
  real code changes (and a product decision on the default folder), not only a
  peer range bump.
- **Other upstream changes to exercise:** CUA enabled by default and the Chat
  mode native tool allowlist (rc.3), Bash/pwsh optional `description` and
  foreground-command background status (rc.4/rc.5), and 0.4's session
  full-text search, auxiliary models, compaction pressure/output changes, PTC
  scoped-repl standardization and removal of the `dsh-agent-tool-presentation`
  selector (not referenced by this plugin). No guide directories exist for rc.5 or
  0.4.0-rc.1; 0.4.0-rc.2 adds `new-text-file-permissions`. The tag also ships
  `docs/upgrade-guide/v0.4.0-alpha.*` guides (e.g. `cordis-associate-colon`, `cordis-event-options`, `auxiliary-models`,
  `agent-loop-create`, `workspace-environment`, `ptc-remove-execution-mode`,
  `llm-type-map-declarations`) that apply to this RC line.
- **rc.2 file-permission change (`new-text-file-permissions`):** on POSIX, new
  text files created through `write`, `apply_patch` or plugin
  `ctx.fs.writeText` now use `0644` (subject to the writer's umask) instead of
  `0600`. Neither the connector nor Penpot creates files via `ctx.fs.writeText`;
  the setup's own secrets keep explicit modes, but agent-created files in
  workspaces become group/world-readable under umask 022. Verify private
  directories/umask in VM UAT and note it for owners of sensitive work.
- **Setup-side UAT:** the static CLI/deep checks do not boot a profile. 0.4 adds
  a required-at-startup `credentials` entry, workspace storage domain v3
  (earlier releases refuse a rewritten file), Cordis 4.3 service/event changes,
  auxiliary-model and compaction migrations, and removal of the
  `dsh-agent-tool-presentation` selector. The setup repository has no
  references to the removed package, but a full disposable-VM fresh install and
  update with real profile/workspace data must pass before tagging.
- **UAT after a connector release on 0.4.0-rc.2:** create and resume Telegram
  sessions, restart/resume, `/model`, `/sync`, `/close` and Archive all, `/web`
  and `/pairing`, a multi-folder workspace (default folder, storage v3
  migration), CUA tools/approvals, session search display, and Chat-mode
  isolation. Run the full test/build/typecheck against DSH 0.4.0-rc.2 and
  Cordis 4.3.
- The plugin-manager package changed 62 files (7 runtime); click through the
  connector row on the Plugins page after rebuilding.

## Setup-side findings

These are shared by both integrations: `setup.sh` installs the runtime and writes the profile patch before either plugin loads.

| Check | Result | Evidence |
| --- | --- | --- |
| dsh package | pass | 245 files changed: 14 runtime under lib/, 3 under src/, 217 under docs/ (install size) |
| setup CLI surface | pass | `allow-version`, `version-exemptions`, `--accept-risk` and `--dsh-version` are present |
| dsh bin | pass | lib/bin.js |
| cordis range | pass | ~4.2.0 -> ~4.3.0 |
| dsh-plugin-manager package | pass | 62 files changed (7 runtime) |
| dsh-app-boot package | pass | 58 files changed (1 runtime) |
| model route config | pass | agent-default-model exposes provider and model |
| `dsh --version` | pass | 0.4.0-rc.2 |
| `dsh plugin version-exemptions` | pass | answered |

## Upstream releases in range

- `0.3.0-rc.3` (2026-12-16): Enabled the Computer Use (CUA) plugin by default and improved guidance and reminders for agents and users by @Tuyixiang, @CreatixChu
- `0.3.0-rc.4` (2026-12-17): Improve Bash tool parameter compatibility so commands run directly when `description` is omitted at execution time. by @koalazf99
- `0.3.0-rc.5` (2026-12-23): Improve pwsh tool parameter compatibility so commands run directly when `description` is omitted, and improve status display for foreground commands that time out and move to the background by @mektpoy
- `0.4.0-rc.1` (2026-12-26): Add session full-text search: the sidebar now searches session titles, message text, thinking, and tool calls, and the model search tools use the same index. by @Magolor
- `0.4.0-rc.2` (2026-12-29): New files created via write, apply_patch, and similar tools now use 0644 instead of the previous restrictive 0600 permissions. by @tianyicui

## Upgrade guides in range

- [`exec-host-allowed-hosts`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.4.0-rc.2/docs/upgrade-guide/v0.3.0-rc.3/exec-host-allowed-hosts) (0.3.0-rc.3)
- [`exec-host-policy-rename`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.4.0-rc.2/docs/upgrade-guide/v0.3.0-rc.3/exec-host-policy-rename) (0.3.0-rc.3)
- [`exec-host-workspaces`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.4.0-rc.2/docs/upgrade-guide/v0.3.0-rc.3/exec-host-workspaces) (0.3.0-rc.3)
- [`session-history-events`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.4.0-rc.2/docs/upgrade-guide/v0.3.0-rc.3/session-history-events) (0.3.0-rc.3)
- [`workflow-ralph-removal`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.4.0-rc.2/docs/upgrade-guide/v0.3.0-rc.3/workflow-ralph-removal) (0.3.0-rc.3)
- [`agent-factory-start`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.4.0-rc.2/docs/upgrade-guide/v0.3.0-rc.4/agent-factory-start) (0.3.0-rc.4)
- [`agent-request-finish-event`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.4.0-rc.2/docs/upgrade-guide/v0.3.0-rc.4/agent-request-finish-event) (0.3.0-rc.4)
- [`compaction-basic-retain-keys`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.4.0-rc.2/docs/upgrade-guide/v0.3.0-rc.4/compaction-basic-retain-keys) (0.3.0-rc.4)
- [`compaction-summary-output-room`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.4.0-rc.2/docs/upgrade-guide/v0.3.0-rc.4/compaction-summary-output-room) (0.3.0-rc.4)
- [`credentials-required-at-startup`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.4.0-rc.2/docs/upgrade-guide/v0.3.0-rc.4/credentials-required-at-startup) (0.3.0-rc.4)
- [`cua-normalized-coordinates`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.4.0-rc.2/docs/upgrade-guide/v0.3.0-rc.4/cua-normalized-coordinates) (0.3.0-rc.4)
- [`cua-system-input-requests`](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.4.0-rc.2/docs/upgrade-guide/v0.3.0-rc.4/cua-system-input-requests) (0.3.0-rc.4)
- …and 7 more in the upstream `docs/upgrade-guide` tree.

No guide directories exist for `0.3.0-rc.5` or `0.4.0-rc.1`; `0.4.0-rc.2` adds
`new-text-file-permissions`. The tag's `v0.4.0-alpha.*` guides apply to the RC
line as noted above.

## Decisions

- **Do not tag `0.4.0-rc.2-0.0.0` as prepared: connector and Penpot are
  blocked.** Required sequence: (1) a connector release for 0.4 that widens its
  peers, adapts the workspace environment, and passes typecheck/tests/VM UAT;
  (2) a Penpot release that widens its peer range and passes
  typecheck/tests/VM UAT; (3) bump setup `plugins.json` `spec`/`fallback`/
  `minimum` to those releases; (4) run the full disposable-VM fresh install
  and update from `0.3.0-rc.2-0.0.1` (profile boot, credentials, workspace v3
  migration, CUA default, Chat mode, Cordis 4.3).
- **Product decision:** how a Telegram workspace maps to DSH 0.4's multi-folder
  workspace environment — which folder is the default cwd, and what `/sync` and
  workspace cards show. The connector currently assumes one `workspace.path`.
- **Branch choice:** this `0.4.0-rc.2` branch is prepared from `origin/main`
  (`c4dbea5`) and supersedes the unmerged `nightly/dsh-0.3.0-rc.5` (and older
  `rc.3`/`rc.4`) branches; all remain local for review.

## Before this can ship

- [ ] Read the breaks and UAT notes above; none may be left unexplained.
- [ ] Run `node --test *.test.mjs` and `bash -n setup.sh entrypoint.sh healthcheck.sh scripts/*.sh`.
- [ ] Run the install and update paths in a disposable VM (`setup-vm-test`).
- [ ] Load this plugin on the new runtime and exercise its page or bot commands.
- [ ] Only then tag the prepared version; tags are immutable.

Generated 2026-12-30T00:00:38Z by `scripts/upstream-watch.mjs`. Static checks unless `--deep` ran; see `docs/UPSTREAM-WATCH.md`.
