# Changelog

## 0.4.0-rc.2-0.0.0

### Changed

- **Aligned to DSH `0.4.0-rc.2` (from `0.3.0-rc.2`).** Covers rc.3–rc.5,
  0.4.0-rc.1 and 0.4.0-rc.2: full-text Session search, auxiliary model
  configuration and multi-folder workspaces; Cordis 4.3; refactored
  agent/workspace/tool APIs; CUA enabled by default and the Chat mode native
  allowlist; Bash/pwsh optional `description`; foreground-command background
  status; rc.2 creates new text files via write/apply_patch/`ctx.fs.writeText`
  with 0644 instead of 0600 (subject to umask). Migration guides include
  `workspace-environment`, `workspace-identity-by-id`, `agent-factory-start`,
  `credentials-required-at-startup`, `auxiliary-models`,
  `cordis-associate-colon`, `cordis-event-options`,
  `ptc-remove-execution-mode`, `tool-registry-selector` and
  `new-text-file-permissions`.
- **Plugins: connector `0.31.0`, Penpot `0.12.0`.** Both release peer ranges
  admit `0.4.0-rc.2`. The connector adds DSH 0.4 workspace environments:
  new sessions start in the main folder, `/sync` follows workspace membership,
  and folders can be added, made main, removed or inspected from the rich
  Folders card and from `/folders` / the workspace system topic's button
  interface. Penpot's peer range widens with Cordis 4.3 and DSH 0.4 tool
  compatibility, with no runtime code change. `plugins.json` pins both
  releases (`spec`, `fallback`, `minimum`).
- **DSH 0.4 workspace registry check.** The shared doctor now reads workspace
  folders from `tables.environments` (`defaultEnvironmentId` → `resources`)
  for domain version 3 as well as the DSH 0.3 `path` record, so a valid 0.4
  workspace is no longer reported with a missing directory.
- **REA VM component `0.1.2`.** The bundled Host plugin's `engines.dsh` range
  widens to `<0.5.0-0`, so DSH 0.4 can mount it.
- **DSH 0.4 workspace state is one-way.** `storages/workspace.json` migrates to
  domain version 3; older runtimes refuse it. The setup update snapshots
  `data/home` and restores it on a failed health gate. Crossing from a 0.3
  setup requires `--i-know-versions-are-incompatible`.
- **UAT passed in disposable VMs.** A fresh install of `0.4.0-rc.2-0.0.0`
  completed with a clean doctor, both services active, latest connector
  `0.31.0` installed, and Penpot `0.12.0` / REA `0.1.2` rows accepted and
  enabled on DSH 0.4. The `0.3.0-rc.2-0.0.1 → 0.4.0-rc.2-0.0.0` update, run
  with the crossing flag, snapshotted `data/home`, migrated `workspace.json`
  from domain 2 to 3, preserved the workspace, session and Telegram bindings,
  and ended with a clean health gate and doctor (1 workspace, every directory
  present). Setup tests: 224 passed; the published-plugin preflight passes
  remotely.
- **Compatibility evidence:** [Telegram connector](TG-CONNECTOR-INCOMPATIBILITIES.md),
  [Penpot plugin](PENPOT-PLUGIN-INCOMPATIBILITIES.md).

## 0.3.0-rc.2-0.0.1

### Fixed

- **Release docs name the current connector.** `AGENTS.md`, `README.md`,
  `docs/VERSIONS.md` and `docs/PLUGINS.md` still said connector `0.26.0` while
  `plugins.json` pins `0.29.0`; they now name `0.29.0`. No installed behaviour
  changes.

## 0.3.0-rc.2-0.0.0

### Changed

- **Aligned to DSH `0.3.0-rc.2`.** A patch RC: Computer Use configuration on
  the Plugins page, a startup fix for deprecated `agents` configuration in
  legacy profiles, and Session panel fixes. The setup checks and both plugin
  peer ranges pass; the runtime packages the integrations import changed in
  metadata/types only (0 runtime files).
- **Plugins:** connector `0.29.0` (catalog and npm latest — widget-first
  `/start` with rich fallback) and Penpot `0.11.0` both admit rc.2; no plugin
  release is required by this DSH patch.
- Compatibility evidence: [Telegram connector](TG-CONNECTOR-INCOMPATIBILITIES.md),
  [Penpot plugin](PENPOT-PLUGIN-INCOMPATIBILITIES.md).

## 0.3.0-rc.1-0.2.2

### Fixed

- **Setup-owned services now survive a reboot without manual host edits.**
  `setup.sh` installs a `dsh.service` drop-in that orders the runtime after
  `user-runtime-dir@<uid>.service` and `user@<uid>.service`, so it cannot race
  the lingering user's `/run/user/<uid>`, and installs
  `/etc/needrestart/conf.d/10-dsh.conf` so unattended library upgrades do not
  restart `dsh.service`, `dsh-updater.service` or the Penpot boot unit outside
  the updater.
- **The optional Penpot stack returns after a reboot.** Enabling it installs
  and enables `penpot.service`, which runs `podman-compose up -d` as root at
  boot; disabling it and uninstalling the setup remove the unit. Data stays in
  `<dir>/design/data`. The templates live in `scripts/host-units.sh`, and
  `scripts/repair.sh --fix` — run by install and by update — applies them to
  existing deployments, so an update from 0.2.1 gets the fragments without a
  manual `setup.sh --yes`.

## 0.3.0-rc.1-0.2.1

### Fixed

- **SDK package availability now checks a real install candidate.** The
  emulator runtime dependency list contains both `libasound2t64` (newer
  Debian/Ubuntu) and `libasound2` (older releases). `apt-cache show` reported
  the removed name as known even when its candidate was `(none)`, so the
  emulator install failed on the whole apt command. `apt_available` now
  requires a non-`(none)` candidate; the fallback package is skipped.

## 0.3.0-rc.1-0.2.0

### Added

- **Shared Android emulator component.** `setup.sh devtools install --tools
  android,emulator` (or the installer's Android emulator question) installs
  Android Emulator, `platforms;android-34` and the API 34
  `google_apis/x86_64` system image into the existing shared
  `/opt/dsh-devtools/android-sdk`. Every project can use one SDK; AVDs remain
  user state under `~/.android/avd`. The emulator is explicit, never part of
  `all`, because it needs `/dev/kvm` and about 5.4 GB.
- A setup skill, `android-shared-sdk`, tells projects to point
  `local.properties` at `/opt/dsh-devtools/android-sdk`, add missing SDK
  components as root instead of creating project-local SDKs, and keep AVDs in
  the user directory.

### Changed

- `docs/DEVTOOLS.md` now distinguishes the Android build stack from the
  optional emulator and documents the shared-SDK rule.

## 0.3.0-rc.1-0.1.2

### Added

- **A `podman` skill for every session.** It covers the setup's rootless Podman
  layout, fully qualified images, always tagging the final build, and the
  important multi-stage case: the compiler stage remains as a large
  `<none>:<none>` image after the final image is tagged. The routine cleanup is
  `podman image prune -f`; broader `-a`/`system prune` commands are described
  with their tradeoffs.
- The skill is shipped from `skills/podman/` and installed with the other setup
  skills on every boot.

### Changed

- `docs/CONTAINERS.md` now recommends dangling-image cleanup instead of a broad
  `podman system prune`, and explains why the intermediate image exists.

## 0.3.0-rc.1-0.1.1

### Fixed

- **A failed REA plugin install no longer leaves a dangling disabled row.**
  When the local `dsh-rea-vm` package could not be installed, the entrypoint
  wrote a `disabled` patch entry for a plugin that was not present. It now
  leaves the managed block out entirely and logs the failure. The rest of the
  profile is unchanged.

## 0.3.0-rc.1-0.1.0

### Added

- **Optional REA reverse-engineering VM.** The interactive installer now offers
  `none`, `standard` (REA + JADX + apktool + Chromium) or `full` (adds Ghidra
  12.2 and JDK 25). The setup builds one immutable Debian template and installs
  a setup-owned `dsh-rea-vm` Host plugin. Each `rea_vm_start` clones the
  template into a fresh guest; `rea_vm_stop` destroys the clone and withdraws
  the `mcp__rea_vm__*` tools. The template is never booted after it is built.
- The plugin exposes `rea_vm_start`, `rea_vm_stop`, `rea_vm_status`,
  `rea_vm_push` and `rea_vm_pull`. REA uses the existing scoped tool families
  (`artifact,android,apktool,flutter` by default; `native,session` for full).
- `setup.sh doctor` checks the template and plugin when REA is enabled.

The choice is interactive, not a `--rea` flag. `REA_INSTALL=none|standard|full`
is accepted in an unattended answers file, and `REA_VM_PROFILE`,
`REA_VM_TEMPLATE` and `REA_VM_MEMORY` tune the component. A failed template
build disables REA without blocking DSH. The component is setup-owned and
versioned with this release; it is not a fourth plugin release track.

## 0.3.0-rc.1-0.0.0

### Changed

- **Aligned to DSH `0.3.0-rc.1`.** The setup installs this line and resets the
  product part to `0.0.0`. The release adds a code-review page, the Session
  panel, Web remote pairing, MCP/CLI connectors, side conversations, and
  experimental IM plugins (Telegram/QQ/Feishu/Lark).
- **Plugins move with this release.** Connector `0.26.0` and Penpot `0.11.0`
  widen their peer ranges to `<0.4.0-0`; both mount and compose on 0.3.0 in a
  disposable VM, and their `minimum`s move with the pins. The setup checks
  pass (CLI, config catalog, cordis 4.2, deep `--version`/`version-exemptions`).
- Compatibility evidence: [Telegram connector](TG-CONNECTOR-INCOMPATIBILITIES.md),
  [Penpot plugin](PENPOT-PLUGIN-INCOMPATIBILITIES.md).

## 0.2.2-rc.5-0.1.2

### Fixed

- **Update snapshots contain only setup-owned state.** The pre-update snapshot
  used to archive the whole service home: rootless Podman storage (9.3 GB),
  SwiftPM/Gradle/npm/Rust caches, and the AVD disks. A 25 GB home produced a
  9.8 GB backup, archived a running emulator mid-write, and a rollback would
  have replaced host and session files. The snapshot now captures `profiles`,
  `sessions`, `attachments`, `skills`, `storages`, `dsh-setup`, `plugins`,
  connector state, the small config files, the pnpm store, and `supervisor`.
  Restore replaces only those paths, leaving caches, containers and AVDs
  untouched. Tar's exit status is checked and a partial archive is rejected.

## 0.2.2-rc.5-0.1.1

### Fixed

- **The Android devtools profile no longer breaks the login PATH.** The
  generated `/etc/profile.d/dsh-devtools.sh` wrote `\$PATH` literally, so a
  new login shell replaced PATH with the two Android directories and lost
  `/usr/bin`; `sudo` and other commands disappeared. The generator now writes
  `$PATH` and the new `devtools.test.mjs` case sources the generated file to
  prove the system PATH survives. Existing hosts can repair the file with the
  command in `docs/DEVTOOLS.md`, or rewrite it with `setup.sh devtools install`
  after updating.

## 0.2.2-rc.5-0.1.0

### Added

- **Google's official Android skills ship with the setup.** `vendor/android-skills/`
  is a pinned, flattened copy of `android/skills` at commit
  `34c494c3338b336e14c8b7af7f64da7c119a7884` (Apache-2.0, 42 skills, provenance
  in `UPSTREAM.md`). The entrypoint now copies both `skills/` and
  `vendor/android-skills/` into `data/home/skills/` at boot; the copies are
  setup-managed, and skills you add yourself are untouched. The curated
  `android-material` skill covers Material 3 and adaptive Android design.

### Changed

- The entrypoint's skill installer takes multiple roots. `skills.test.mjs`
  checks frontmatter, duplicate names, the Apache license copies and
  provenance; the repair test covers a vendored install.

## 0.2.2-rc.5-0.0.1

### Changed

- **The connector floor moves to 0.25.1.** That release uses DSH 0.2.2's
  durable model selection (`agent.model`), so a model switch from Telegram or
  the Web UI writes one recorded route instead of two; a choice made while a
  session is idle is applied when the agent starts. `plugins.json` now pins
  `spec`/`fallback`/`minimum` 0.25.1, so a boot reinstalls older connectors.
- The Penpot pin stays 0.4.6. npm latest 0.10.4 passes the same checks; the DSH
  bump does not require moving it.

## 0.2.2-rc.5-0.0.0

### Changed

- **Aligned to DSH `0.2.2-rc.5`.** The setup installs this release and resets
  the product part to `0.0.0`. The line brings a durable model-selection
  projection (`model/selection`), `BundleInfo.update` in the plugin manager,
  cordis `~4.1.0`, and a rewritten tool execution pipeline.
- **Compatibility:** the setup checks pass; both integrations keep their peer
  ranges, client bundles and bundle patches. The Telegram connector needs UAT
  around the new model-selection projection (its `/model` state is now a second
  source of truth); the Penpot plugin needs a tool-call click-through. See
  [Telegram connector](TG-CONNECTOR-INCOMPATIBILITIES.md) and
  [Penpot plugin](PENPOT-PLUGIN-INCOMPATIBILITIES.md).
- **Search default:** on DeepSeek provider routes, 0.2.2 uses Messages search
  (`web/deepseek-search-llm-request`); other routes keep
  `deepseek-search-api`. The setup writes no `searchProvider`, so a
  gateway-routed DeepSeek deployment should verify search still works.

## 0.2.1-rc.5-0.18.1

### Fixed

- **The SDK path accepts `Xcode.app` and `darwin.xtoolsdk` again.** The updater
  and `docs/DEVTOOLS.md` already allowed those directory inputs, but
  `setup.sh devtools sdk` still required a regular file. It now checks that the
  path exists and is reachable by the service user, then lets xtool validate
  the input.

## 0.2.1-rc.5-0.18.0

### Added

- **Devtools actions for the Telegram connector.** The root updater now
  exposes `POST /devtools` with the whitelisted actions `install`, `remove`,
  `sdk` and `logout`. It runs `setup.sh devtools ...` as a job, reports stage
  and log tail through the existing `/status`, and supports the existing
  `/cancel`. Paths are validated (absolute, `.xip`/`.app`/`.xtoolsdk`, regular
  file) and the command is an argv array, never a shell string. There is no
  login endpoint: Apple credentials and 2FA stay out of Telegram.
- SDK extraction gets a two-hour deadline; install and remove get the normal
  devtools timeout. Jobs do not send a duplicate Telegram report; the connector
  card is the reporter.

### Changed

- `docs/UPDATER.md` documents the devtools endpoint and its job shape.

## 0.2.1-rc.5-0.17.1

### Fixed

- **The login-free iOS path now says `xtool new --skip-setup`.** `xtool new`
  without the flag invokes `xtool setup` and asks for Apple credentials, which
  defeats a dev-only install. The docs also call out that plain `xtool dev` is
  `dev run` (login required) while `xtool dev build` is the build-only command.

## 0.2.1-rc.5-0.17.0

### Added

- **Apple login is opt-in for the iOS toolchain.** `install --devtools ios`
  installs Swift and xtool but does not authenticate. `setup.sh devtools sdk
  --xcode <Xcode.xip>` installs the Darwin SDK without an Apple account, and
  `xtool dev build` then works; `xtool dev run`, `build --sign` and device
  installs refuse without a token. `setup.sh devtools login` (or
  `apple-login`) runs the interactive Apple authentication only when you ask
  for it; `logout` and `auth-status` manage the token. The token lives in the
  service user's home, so logging in also gives the agent deploy ability —
  docs state that boundary and the separate-user alternative.
- The iOS install summary now prints the no-login SDK path and the opt-in
  login path instead of telling everyone to run `xtool setup` (which forces a
  login first). `devtools sdk` uses a disk-backed `TMPDIR`, so Xcode extraction
  does not fill a 4 GB `/tmp` tmpfs.

## 0.2.1-rc.5-0.16.1

### Fixed

- **Sourced helper calls now keep their deployment directory.** `setup.sh`
  changes the working directory while defining helpers, so `set_deployment`
  fell back to `/srv/dsh` when a caller sourced it from a throwaway directory.
  It now prefers the `DEPLOY_DIR` captured before the `cd`; this is what made
  the update-path CI probe depend on a live deployment and fail on a clean
  runner. No installed behaviour changes.

## 0.2.1-rc.5-0.16.0

### Added

- **Optional mobile build toolchains.** `setup.sh install --devtools
  none|ios|android|all` (or the new install question) adds host toolchains
  beside DSH, like the Penpot stack: `ios` installs Swift 6.4.2 and xtool
  1.24.0, `android` installs OpenJDK, the Android command-line tools, SDK
  platform 36, build-tools 36.1.0, NDK 30 and CMake. Versions are pinned in
  `devtools.json`; the installed trees live under `/opt/dsh-devtools` and a
  setup update never replaces them.
- **`setup.sh devtools status|install|remove`.** Install and remove one
  toolchain later without re-running the installer; `install` writes
  `DSH_DEVTOOLS`, `ANDROID_HOME`, `ANDROID_SDK_ROOT`, `ANDROID_NDK_HOME` and
  `JAVA_HOME` into `.env` and `status` reports a requested-but-missing tree.
- The installer prints the exact `xtool setup` command after an iOS install.
  That one step still needs an Apple ID and an Xcode.xip; the setup installs
  the toolchain, not Apple's SDK or license.

### Changed

- The plan names the selected toolchains and their disk cost; a fresh
  interactive install asks once, and `--yes` stays `none` unless the flag or an
  answers file says otherwise.
- `docs/DEVTOOLS.md` covers the iOS/Android stacks, the Apple-specific step,
  disk/OS support, update policy and the security boundary.


## 0.2.1-rc.5-0.15.4

### Changed

- **Connector updates no longer rebuild the whole profile.** `entrypoint
  reset-plugin` now removes and reinstalls only the connector package, reusing
  the existing `node_modules` and lockfile. The full wipe stays as a fallback
  when the targeted install fails, and the supervisor still restores the
  previous state if even that fails. In the VM the reset step went from a full
  profile install to a one-package install (`profile plugin layer updated
  without a full reinstall`), and a bogus target rolled back cleanly.
- `plugins.json` names connector `0.19.2` for `spec`/`fallback`; `minimum` stays
  `0.15.2`, so an older deployment is not forced to update at boot.

## 0.2.1-rc.5-0.15.2

### Changed

- **The connector floor is now `0.15.2`.** `0.15.1` shipped a Plugins-page
  configuration form that did not render, and the setup documents that form as
  the way to configure the connector. `plugins.json` now names `0.15.2` for
  `spec`, `fallback` and `minimum`, so a deployment still on a lower version
  reinstalls at its next boot or through `/system update connector`. Suggested
  installs already resolved npm `latest`, so fresh installs were unaffected.

## 0.2.1-rc.5-0.15.1

### Fixed

- **Penpot export downloads.** The frontend container now mounts the shared
  `design/data/assets` directory read-only. Penpot's frontend nginx already
  proxies `/assets` to the backend; the backend answers asset requests with
  `X-Accel-Redirect: /internal/assets/...`, which the frontend serves from that
  directory. With the mount missing, the redirect landed on an empty directory
  and `export-binfile` downloads were 404s.
- **The `penpot` CLI through its launcher.** The `/usr/local/bin/penpot` symlink
  now runs the CLI (real-path check instead of an `endsWith` on the symlink
  name), `export` decodes the transit `{"~#uri": …}` download event, and the
  download request carries the access token instead of a bare GET that got 401.

## 0.2.1-rc.5-0.15.0

### Added

- **Choose the plugins at install time.** The installer asks whether to add the
  suggested plugins — the Telegram connector (recommended) and the Penpot
  plugin when the Penpot stack is enabled. `--plugins suggested|none` (legacy
  `setup`/`ui`) or `DSH_PLUGINS` answers it unattended. `none` is the
  UI-managed path: install and configure them from the Plugins page with DSH's
  own plugin manager.
- **Suggested plugins are latest at install time.** A suggested install
  resolves the newest published npm version for each selected plugin and pins
  the installed version; `plugins.json` becomes the registry-unreachable
  fallback and the `minimum` floor. The Penpot fallback is raised to `0.4.6`.
  An explicit `DSH_TELEGRAM_PLUGIN`/`PENPOT_PLUGIN_REF` still opts out.

### Changed

- **CLI polish, HIG pass.** `penpot` is the command name (`components` stays as
  an alias), Penpot is named as such in the plan and summary, and the help says
  plainly that DSH and Penpot are independent. `NO_COLOR=1` disables ANSI,
  `status` explains a 401 as authentication rather than failure, `update --check`
  says how to apply, and the closing hint names `./setup.sh update` instead of
  the removed `update.sh`. The `Customize` prompt now lists what it changes.

### Fixed

- **`--ref` installs the version it checks out.** The plan and `.env` used the
  source checkout's `VERSION` even when `--ref` selected another release; the
  plan now reads that ref's `VERSION`, so `--ref vX` records and reports `vX`.

## 0.2.1-rc.5-0.14.15

### Fixed

- **`--containers none` on a fresh host.** Enabling lingering is now part of
  `ensure_user`, not of the Podman setup: the unit requires
  `XDG_RUNTIME_DIR=/run/user/<uid>` and `ReadWritePaths` on that directory, and
  a service user who never logs in has no `/run/user/<uid>`. Without it
  `dsh.service` exited with `226/NAMESPACE` and the install timed out at the
  health gate.
- **A custom `SERVICE_USER` survives repair and update.** The installer writes
  `SERVICE_USER` to `.env`, uses it as the default on a re-run, resolves it from
  the unit (then `.env`) for `doctor`/`update`, and passes it to
  `scripts/repair.sh`. Previously the final doctor expected `dsh`'s uid and
  `--fix` chowned `data/` to `dsh`, so the runtime of a `dshtest` deployment
  could not write its own data directory.

## 0.2.1-rc.5-0.14.14

### Changed

- **Penpot plugin `0.4.1`.** Docs only: the README, design notes and install
  guide describe the plugin on its own, with no references to this setup. The
  code is the same as `0.4.0`; the setup pin is raised so a managed deployment
  serves the same text the standalone package does.

## 0.2.1-rc.5-0.14.13

### Added

- **`setup.sh install --plugins ui`.** The setup installs only the DSH runtime
  (and the design stack when asked); both plugins are installed and configured
  from the **Plugins** page. The connector `0.15.0` has a Configure page for the
  bot token, allowed ids and admin id; the Penpot plugin `0.4.0` has one for the
  API URL and token. `.env` remains a fallback, not a requirement.
- The boot honors `DSH_PLUGINS=ui`: it does not install, pin or patch the
  plugins, and the setup-managed path stays the default (`--plugins setup`).
- Connector `0.15.1` is pinned for the setup-managed mode.

## 0.2.1-rc.5-0.14.12

### Changed

- **Penpot plugin `0.4.0`: configure it from the Plugins page.** On DSH
  `0.2.1-rc.5` or newer, the `dsh-penpot` row gains a **Configure** page with
  the API URL and access token; **Save** writes the row's config, so a desktop
  install needs no environment export or profile edit. The setup pins `0.4.0`
  and raises the floor; the managed `.env` values remain the fallback and are
  overridden by the page.

## 0.2.1-rc.5-0.14.11

### Added

- **`components --bind <address>` and `--dir <directory>`.** A host can run
  only the design stack on its LAN address, with no DSH deployment:
  `sudo ./setup.sh components --dir /srv/penpot --bind 192.168.2.98 enable design`.
  `DSH_BIND_IP` from the environment is honoured too. This is the server half of
  the remote-desktop scenario in `docs/REMOTE-PENPOT.md`.
- The remote scenario is documented end to end: the server stack, the CA trust
  on the laptop, and the `dsh-penpot-plugin` `apiUrl`/`token` configuration
  (including a desktop app launched from Finder, where shell exports do not
  reach the runtime).

## 0.2.1-rc.5-0.14.10

### Changed

- **DSH and the design stack have separate lifecycles.** `setup.sh components
  enable|disable|configure design` manages only the stack: it writes the design
  env, starts/stops the containers, the TLS sidecar and ufw, and does **not**
  restart `dsh.service`. The Penpot tools load (or disappear) on the next
  runtime start; `setup.sh install` still restarts the runtime as part of a
  repair.
- **The design stack installs standalone.** `setup.sh components --dir <dir>
  enable design` works without a DSH `.env`; DSH keys are written only when a
  deployment is present, and no runtime restart is attempted.
- **DSH installs without the design stack.** `setup.sh install --design none`
  (the default) leaves the stack out; `--design penpot` adds it.
- Connector `0.14.1` matches the behavior in the `/components` card and its help.

## 0.2.1-rc.5-0.14.9

### Fixed

- **The token docs say "exported".** `read -rsp … PENPOT_ACCESS_TOKEN` creates a
  shell variable; `./setup.sh` runs as a child and never sees it, so the setup
  kept the stored (possibly revoked) token while the user's own curl worked.
  The docs now show `export PENPOT_ACCESS_TOKEN` (or the one-line
  `PENPOT_ACCESS_TOKEN="$…" ./setup.sh …`).
- The `penpot-token` doctor message no longer blames the HTTP Copy button when
  the stored value is simply not accepted; it names the settings page and the
  env file to update.

## 0.2.1-rc.5-0.14.8

### Fixed

- **The HTTPS sidecar is recreated with the frontend.** nginx resolves
  `penpot-frontend` once at start; recreating only the frontend left the sidecar
  pointing at the old address, so `:8443` returned 502 while `:8090` worked.
  The update, component and install paths now force-recreate
  `penpot-frontend penpot-tls` together.
- **The Penpot token is a stored answer, not a prompt.** `setup.sh install`,
  `update` and `components enable design` no longer ask for it on every run.
  They read `PENPOT_ACCESS_TOKEN` from the environment/`--config`, keep the
  stored value, mirror it into both env files and warn when none is set — the
  same behaviour as the other answers. `docs/DESIGN.md` says how to set it.

## 0.2.1-rc.5-0.14.7

### Fixed

- **The Penpot frontend is recreated when the stack is reconciled.** A
  `podman-compose up -d` that only restarts the frontend leaves the old
  `PENPOT_PUBLIC_URI` in `js/config.js`; the update, the component action and
  the install path now pass `--force-recreate penpot-frontend`. That is what
  applies the HTTPS public URI (and any future frontend env change).

## 0.2.1-rc.5-0.14.6

### Fixed

- **The HTTPS Penpot UI called the HTTP origin.** The frontend's
  `PENPOT_PUBLIC_URI` was the plain-HTTP address, so the page served on `:8443`
  fetched `http://…:8090/api/…` and the browser blocked it as mixed content.
  The frontend now advertises the HTTPS origin; the backend keeps HTTP for the
  agent's export downloads.
- **The CA instructions name the right machine and path.** The hint printed a
  relative `design/certs/ca.crt` and host-side trust commands. It now prints the
  absolute host path, the `scp` command, and the trust commands to run on the
  laptop against the downloaded file (Firefox included).

## 0.2.1-rc.5-0.14.5

### Fixed

- **Generated `design/certs/` no longer blocks updates.** The HTTPS certificate
  lives inside the checkout but is generated state; it is ignored now, and the
  update's dirty check ignores untracked files (a modified tracked file still
  stops the checkout). A host that had already generated certificates hit
  `working tree is dirty` on the next update.

## 0.2.1-rc.5-0.14.4

### Fixed

- **The updater reloads after a successful update.** The sidecar only exited to
  reload the checkout when the child printed `stopping dsh`; the real update
  script never did, so the process kept running the code it started with. After
  `0.13.3` that meant it still called the removed `update.sh` and the next
  `/system update setup` failed with exit 127. A successful update now always
  reloads; a failure before the stop still keeps the process for `/status`.

## 0.2.1-rc.5-0.14.3

### Changed

- **Connector `0.14.0` is the new floor.** It has one command surface:
  `/menu` (and `/start` in the bot chat) posts the control card with Status,
  Workspaces, Web link, Help, Update, Restart, Plugins and Components buttons;
  `/plugin` became `/plugins` with subcommands; `/system components` became
  `/components`; `/status` in the bot chat became `/system status`; the alias
  table and `/man` are gone. `plugins.json` pins it and raises the minimum.

## 0.2.1-rc.5-0.14.2

### Fixed

- **`uninstall` and `update` accept `--config`.** The smoke workflow drives
  both from an answers file; the new commands only parsed `--dir`. The shared
  `load_config` now runs for them too, so `./setup.sh uninstall --yes --config
  answers.env` works like the install path.

## 0.2.1-rc.5-0.14.1

### Fixed

- **The lone-download test clones a tag, not `main`.** A CI checkout of a tag
  has no local `main` branch, so the bootstrap test failed there while passing
  in a developer clone. The test now uses the newest tag, which is what the
  bootstrap fetches anyway.

## 0.2.1-rc.5-0.14.0

### Changed

- **One setup script.** `install.sh` and `update.sh` are merged into `setup.sh`
  with explicit commands: `install` (the default), `update`, `status`,
  `doctor`, `components`, `uninstall` and `help`. The updater service, the
  smoke workflow, the tests and the docs use the new surface. The old flags are
  rejected with the command that replaced them (`--uninstall` → `uninstall`,
  `--doctor` → `doctor`, `--apply` → `update`, `--component` → `components`,
  `--status` → `status`).
- **`components` is a first-class command.** `components list`, `enable NAME
  [port]`, `disable NAME`, `configure NAME [port]` and `port NAME PORT`.
- **`--allow-incompatible`** is the readable spelling of the update crossing
  flag; `update` still accepts the long `--i-know-versions-are-incompatible`
  form for the updater's existing contract.
- The terminal UX follows one vocabulary and one shape: a plan before changes,
  `--check` for a dry run, `--yes` for unattended runs, actionable errors that
  name the command to use, and a short summary with the next steps.

## 0.2.1-rc.5-0.13.8

### Fixed

- **The CA certificate is readable for `scp`.** `design/certs` is now `0755`
  (the private keys stay `0600`), so the trust instructions work as the login
  user instead of requiring sudo just to copy the file off the host.

## 0.2.1-rc.5-0.13.7

### Fixed

- **The update's design reconcile opens the HTTPS port too.** It now runs the
  same ufw helper as a component enable, so `https://…:8443` is reachable after
  `/system update setup` without a second component action.
- CI runs `tls.test.mjs` and syntax-checks `scripts/design-tls.sh`.

## 0.2.1-rc.5-0.13.6

### Added

- **HTTPS front for Penpot.** The design stack now publishes the frontend over
  TLS on `DSH_DESIGN_TLS_PORT` (default `8443`), signed by a local CA generated
  under `design/certs/`. The browser gets a secure origin, so Penpot's token
  **Copy** button works; trust the CA once and the warning is gone. The agent
  keeps using the plain-HTTP port. The installer prints the per-OS trust
  commands, the CA survives updates, and `--doctor` reports a missing or stale
  certificate as `design-tls`.
- **Updates reconcile a running design stack.** `update.sh --to` now re-issues
  the certificate, chowns the assets directory and runs `podman-compose up -d`
  when the design stack is enabled and running, so a new compose service (this
  HTTPS front) or a pinned image reaches the deployment without a manual
  component action.

## 0.2.1-rc.5-0.13.5

### Fixed

- **The doctor's design-assets test no longer assumes a non-1001 runner.**
  GitHub's runner is uid 1001, the same as the Penpot images, so the new check
  reported `ok` there and the test expected `fail`. The test now verifies the
  directory owner and accepts either outcome; the check itself is unchanged.

## 0.2.1-rc.5-0.13.4

### Fixed

- **Penpot export works on a fresh stack.** Podman creates the
  `design/data/assets` bind mount as root, while the Penpot images run as uid
  1001, so the backend failed every `export-binfile` with `io-exception` (media
  writes would fail too). `install.sh`, `update.sh --component design enable`
  and `--doctor --fix` now create the directory and chown it to 1001; the
  doctor reports a wrong owner instead of leaving it silent.
- **The design stack is pinned to Penpot `2.18.6`** instead of the floating
  `2.18` tag, so a deployment runs the tested release.
- **A truncated Penpot token is caught at the prompt.** On an `http://` origin
  the browser has no clipboard API, so Penpot's Copy button fails and the
  clipboard keeps an older value. The installer now warns when the pasted value
  is not a 5-part token, and `--doctor` probes the stored token with
  `get-profile` instead of trusting the file.
- **The `penpot` CLI asks for JSON and reads Penpot's real export/import.**
  Penpot answers transit without `Accept: application/json`, and both binfile
  endpoints are SSE streams; the CLI now matches the plugin.

### Changed

- **The Penpot plugin floor is `0.3.1`.** That release sends the JSON accept
  header, parses the SSE export/import responses and sends the required
  `team-id` when searching. `plugins.json` pins it.

## 0.2.1-rc.5-0.13.3

### Fixed

- **The `penpot` CLI was not executable.** `design/penpot.mjs` was committed
  without the executable bit and the installer only symlinked it, so
  `/usr/local/bin/penpot` answered `Permission denied`. The file is executable
  in the repository now and `install.sh` sets the mode before linking.

## 0.2.1-rc.5-0.13.2

### Fixed

- **A profile written by 0.13.1 could not install a plugin.** The entrypoint
  recorded an npm dependency as the full `name@version` spec; pnpm reads that as
  `name@name@version` and refuses the whole install with
  `ERR_PNPM_SPEC_NOT_SUPPORTED_BY_ANY_RESOLVER`, so a boot that needed to
  install or repair a plugin failed — and the design component could not install
  the Penpot plugin at all. The profile now records the bare version,
  `reset-plugin` turns it back into a spec, and a boot repairs a profile an
  older release already wrote.

## 0.2.1-rc.5-0.13.1

### Fixed

- **Connector `0.13.1` is the new floor.** That release probes the address the
  Web UI actually advertises instead of hardcoded loopback, so a deployment
  bound to the LAN address no longer shows
  `web: 127.0.0.1:4310 answered unreachable` in `/system status`.
  `plugins.json` pins `0.13.1` and raises its minimum to match.

## 0.2.1-rc.5-0.13.0

### Changed

- **Plugins install from npm.** `plugins.json` now carries an exact npm `spec`
  and a GitHub `fallback` of the same release. A fresh install uses the
  registry; if it is unreachable, the same release installs from the tag. The
  installer/updater/entrypoint understand both forms, and the fallback only
  applies to a checkout install, never to an explicit update target.
- **`/system update connector` follows the installed source.** A connector
  installed from npm resolves the newest registry version; a git-installed one
  keeps using tags. The supervisor accepts and validates both exact specs.

- **Plugins are versioned and released independently of the setup.** The
  connector is `0.13.0` (plain semver) and the Penpot plugin `0.3.0`; neither
  tag has to match the setup tag any more. The setup pins a recommended `ref`
  and a `minimum` in the new `plugins.json`. A fresh install uses the ref; a
  boot only forces a reinstall when the installed version is below the minimum,
  so a newer compatible plugin installed from the bot survives updates and
  reboots.
- **`/system update connector` now moves the connector** to the newest
  compatible tag instead of reinstalling the setup-pinned one. The supervisor
  receives the exact ref and runs the same `reset-plugin` path inside a trial;
  a bad install or an unhealthy boot restores the previous state.
- **`/system update penpot` and `/system update plugin <name>`** update any
  GitHub-installed bundle through the host plugin manager, wrapped in a trial,
  with the previous version restored if the new one fails.
- **Standalone installs are documented** (`docs/PLUGINS.md`, and each plugin's
  `docs/STANDALONE.md`). Both plugins run in any DSH profile; the setup adds
  packaging and lifecycle, not capability.

### Removed

- The `plugin.ref` field in `components.json`; plugin pins live in
  `plugins.json`.
- The release-tag CI check that required a connector tag matching the setup
  tag.

### Fixed

- **The installer asks for the Penpot access token, and Enter keeps the stored
  one.** `install.sh`, `./update.sh --apply` and `./update.sh --component design
  enable` prompt on every interactive run; the value is never echoed and is
  mirrored into both `.env` files. A non-interactive run (the updater,
  `/system components`, `--yes`) uses the stored token without prompting.

## 0.2.1-rc.5-0.12.11

### Fixed

- **The Penpot access token is stored in both `.env` files.** If it was entered
  only in `/srv/dsh/.env`, the design component now mirrors it into
  `design/.env` (and vice versa), so a re-created design env or a later update
  cannot lose it. Re-running install/update never asks for it again.

## 0.2.1-rc.5-0.12.10

### Changed

- **Penpot plugin pinned at `v0.2.0`.** That release removes the optional MCP
  backend: the plugin is API-only, so the managed row no longer writes
  `backend: auto` and a locally registered MCP server cannot silently replace
  the API (and break export). The plugin now loads even before a token is set;
  `penpot_status` says `none` until `PENPOT_ACCESS_TOKEN` is present.

## 0.2.1-rc.5-0.12.9

### Fixed

- **Remote access to Penpot through ufw.** Published container ports are
  DNAT'd to the podman bridge, so they hit ufw's **forward** policy, not the
  INPUT rule for the published port. `localhost` worked while the LAN timed out.
  The design component now also adds
  `ufw route allow in on <LAN-interface> out on <podman-bridge>`.

## 0.2.1-rc.5-0.12.8

### Fixed

- **Penpot's database URI no longer carries credentials.** Penpot does
  `(.setJdbcUrl (str "jdbc:" uri))`; PGJDBC then treats
  `user:password@host` as the hostname, producing
  `UnknownHostException: penpot:…@penpot-postgres`. The compose file now uses
  `PENPOT_DATABASE_URI: postgresql://penpot-postgres:5432/penpot` plus
  `PENPOT_DATABASE_USERNAME` / `PENPOT_DATABASE_PASSWORD`, which is the shape
  Penpot's config expects.

## 0.2.1-rc.5-0.12.7

### Fixed

- **`ProtectHome=read-only` plus an explicit writable runtime path.** BindPaths
  did not pierce `ProtectHome=yes`, so the service still saw `/run/user/995` as
  inaccessible. The unit now keeps home read-only and lists
  `ReadWritePaths=<dir>/data /run/user/<uid>`; rootless Podman can create its
  netns there without hiding the rest of the home directories.

## 0.2.1-rc.5-0.12.6

### Fixed

- **The unit uses the service user's numeric UID.** `%U` expands to `0` in a
  system unit, so `XDG_RUNTIME_DIR` and `BindPaths` pointed at `/run/user/0`
  and rootless Podman failed with `lstat /run/user/0: permission denied`. The
  installer now writes `id -u dsh` into the unit.
- **An inherited `DESIGN`/`CONTAINERS` environment variable no longer overrides
  the deployed `.env`.** Running `sudo ./install.sh --containers podman` from a
  shell that carried the service environment could rewrite `DESIGN=penpot` as
  `none` and disable Penpot. Only `--design`, `--containers` or a config file
  may change those two on a repair.

## 0.2.1-rc.5-0.12.5

### Fixed

- **Rootless Podman uses `/run/user/<uid>` again, exposed through
  `ProtectHome`.** `/run/dsh` was still refused by pasta; the standard runtime
  dir works. The unit now sets `XDG_RUNTIME_DIR=/run/user/%U` and
  `BindPaths=-/run/user/%U`, so the path is available despite
  `ProtectHome=yes`. Lingering keeps the user manager and the directory alive.

## 0.2.1-rc.5-0.12.4

### Fixed

- **Rootless Podman's runtime dir is `/run/dsh`.** With
  `XDG_RUNTIME_DIR=$DATA_HOME/.local/state`, pasta failed to open its network
  namespace (`Couldn't open network namespace ...: Permission denied`), and
  `/run/user/<uid>` is hidden from the service by `ProtectHome=yes`. The unit
  now declares `RuntimeDirectory=dsh` (mode 0700) and exports
  `XDG_RUNTIME_DIR=/run/dsh`; the installer creates the directory too, so a
  manual `sudo -u dsh` test uses the same path.

## 0.2.1-rc.5-0.12.3

### Fixed

- **Rootless Podman gets `pasta`.** Podman 5 defaults rootless networking to
  pasta; without the `passt` package a run failed with `could not find pasta,
  the network namespace can't be configured`. The installer installs `passt`
  and enables lingering for the service user, so the systemd user manager and
  its cgroup are available (no more "no systemd user session" warnings).

## 0.2.1-rc.5-0.12.2

### Fixed

- **The service user's home is the data directory.** Older installs created
  `dsh` with `--home-dir /srv/dsh`, which is root-owned; rootless Podman then
  failed with `stat /srv/dsh/.config: no such file or directory`. The installer
  moves the home to `/srv/dsh/data/home` and the unit exports
  `XDG_RUNTIME_DIR=/srv/dsh/data/home/.local/state`.
- The installer creates `$DATA_HOME/.config` as well, so a manual
  `sudo -u dsh podman …` works once `XDG_RUNTIME_DIR` is set.

## 0.2.1-rc.5-0.12.1

### Fixed

- **ufw and Podman are wired together for the design stack.** Docker used to
  bypass ufw; Podman does not, so containers could not resolve each other and
  Penpot failed with `host not found in upstream "penpot-backend"`. When ufw is
  active, `install.sh --design penpot` and `update.sh --component design enable`
  now add the bridge allow/route rules and the LAN rule for the Penpot port.
  The rules outlive `--uninstall`; `docs/DESIGN.md` and `docs/CONTAINERS.md` say
  so and show how to remove them.

## 0.2.1-rc.5-0.12.0

Maintenance release; installer, updater and supervisor unchanged. Aligned with
connector 0.12.0, the words-only control surface (no emoji outside Telegram
reactions).

## 0.2.1-rc.5-0.11.1

Maintenance release; installer and updater unchanged. Aligned with connector
0.11.1, which keeps the typed `confirm` fallback for scripted workspace removal
and unbinding.

The setup repo ships in lockstep with `dsh-telegram-connector`: `VERSION` is the
tag and the connector tag at once. Connector-side changes are in
that repository's changelog; this file records what the installer, the
supervisor, the updater and the entrypoint changed.

Earlier releases are the git tags; this file starts at `0.2.1-rc.2-0.6.0`.

## 0.2.1-rc.5-0.11.0

### Changed

- **First run is four answers.** Provider, model, provider key and bot token (plus
  the allowlist when Telegram is enabled) are asked first; everything else uses
  a default shown in the plan, and one `Customize` question opens the advanced
  set. The plan is printed before the question and again after customization.
- **`--config` is documented as review mode.** Without `--yes` the installer
  still prompts for every value with the file as the default; the example says
  how to run unattended.
- **Waits are visible.** The health gate prints elapsed time, npm failures are no
  longer silenced, and the update health wait does the same.
- **`update.sh --help` is a real help screen** and exits 0; the usage documents
  exit codes (`0` no newer tag, `2` newer tag exists, `1` error). The apply
  prompt is `[Y/n]`, matching the installer.
- **The updater returns release notes.** `POST /target` includes the DSH delta,
  recent commit subjects and the cross-version flag, for the card.
- **The plan lists what a re-run writes and keeps**; `install.sh --version`
  prints the setup and DSH versions.

### Fixed

- **`--purge` cannot be aimed at a system path or a non-deployment.** The path is
  resolved and checked, a real purge asks for the path to be typed, and `data/`
  is tarred to `/var/backups/dsh-purge-*.tgz` before deletion.
- **Bootstrap help no longer advertises `--tier` or says Docker.**
- **A failed install names the safe next step** (re-run keeps the answers).
- **The down-report matches the boot behavior:** prompts are queued, commands are
  refused and must be sent again.
- **Truncated updater reports say so** instead of ending mid-sentence.


The setup repo ships in lockstep with `dsh-telegram-connector`: `VERSION` is the
tag and the connector tag at once. Connector-side changes are in
that repository's changelog; this file records what the installer, the
supervisor, the updater and the entrypoint changed.

Earlier releases are the git tags; this file starts at `0.2.1-rc.2-0.6.0`.

## 0.2.1-rc.5-0.11.0

### Fixed

- **Penpot's compose services use the names its images expect.** The frontend
  nginx config hardcodes `penpot-backend` and `penpot-exporter`; our Podman
  migration had renamed the services to `design-*`, so nginx failed with
  `host not found in upstream "penpot-backend"` and the stack never listened on
  8090. The services are now `penpot-postgres`, `penpot-redis`,
  `penpot-backend`, `penpot-exporter`, `penpot-frontend`, matching the upstream
  images and their internal URIs.

## 0.2.1-rc.5-0.10.6

### Fixed

- **Podman DNS is installed.** `apt_install` runs with
  `--no-install-recommends`, so `podman` did not pull `aardvark-dns`; compose
  containers started without DNS and Penpot never became healthy. The installer
  now installs `netavark` and `aardvark-dns` explicitly.
- **`set_env` preserves the file's owner and mode.** Rewriting `.env` through a
  temporary file used to leave it `root:root 0600`; the deployed `root:dsh 0640`
  is kept. `design_apply` also restores it after writing the Penpot keys.
- The installer warns when Ubuntu's AppArmor restriction
  (`kernel.apparmor_restrict_unprivileged_userns=1`) makes rootless Podman fail
  with `newuidmap: Operation not permitted`, and `docs/CONTAINERS.md` gives the
  fix.
- `--uninstall` no longer reads an unreadable `.env` before its root check.
- Tests strip the deployment environment (the agent's shell inherits
  `DESIGN`/`CONTAINERS`), so the suite is host-independent.

## 0.2.1-rc.5-0.10.5

### Fixed

- **The plan no longer says `git auth: none` when a manifest already exists.**
  It reports the deployed accounts (`1 account(s): github/https (deployed
  manifest kept)`) without printing any token. The prompt now says that
  existing accounts are kept, so a repair cannot look like it removed them.
  The manifest and generated `.gitconfig` were never touched by the installer.

## 0.2.1-rc.5-0.10.4

Release-notes and skill-text fix for the `apple-hig` skill that shipped in
0.10.3; the connector maintenance tag moves with it.

### Fixed

- The `apple-hig` skill's tab-bar and segmented-control guidance now matches the
  current HIG wording: a small, stable set of tabs (about five or fewer), not a
  fixed 2–5 range, and about five segments on iPhone.
- The 0.10.3 notes now record the `apple-hig` skill and the `skills/` install
  step under the release that shipped them, instead of leaving them under
  "Unreleased".

## 0.2.1-rc.5-0.10.3

Publisher-token prompt fix and the connector update-flow release.

### Added

- A shipped **`apple-hig` skill**: a distilled, link-first guide to Apple's Human
  Interface Guidelines for designing, reviewing, and implementing iOS, iPadOS,
  macOS, tvOS, visionOS, watchOS, and Apple-flavored web UI. It is available in
  every session (`/skills`, `/skill apple-hig`) and the agent can load it when a
  task matches its description.
- The entrypoint now installs the checkout's `skills/` directory into
  `data/home/skills/` at boot. The copies are managed by the setup, so a release
  refreshes them; skills a user adds under other names are untouched.

### Fixed

- **The installer no longer echoes publisher tokens.** The prompt is masked and
  an existing value is kept unless a new one is typed (blank = keep). Only
  `install.sh` writes the key; `update.sh` never touches it, and `repair.sh`
  only collapses duplicate keys. A regression test feeds a deployed
  `DSH_TELEGRAM_PUBLISHER_TOKENS` through `--check` and asserts the count is
  preserved and the tokens are not printed.

## 0.2.1-rc.5-0.10.2

Connector UX fixes; the setup pin moves with them.

- Take over asks for confirmation and says it restarts dsh (all sessions).
- Publisher-token errors include Telegram's reason and the fix.
- Unconfirmed delivery is explained, with "check the chat before resending".
- The update card drops Cancel as soon as nothing is draining.

## 0.2.1-rc.5-0.10.1

Test-only fix for the 0.10.0 tag build: the CI runner already has Podman, so the
installer plan says `podman present` instead of `installs podman`. The test now
accepts both. No setup behaviour changed.

## 0.2.1-rc.5-0.10.0

**Docker is gone.** The setup installs Podman instead: rootless for the agent,
rootful for the optional Penpot stack. There is no `docker` dependency, no
docker group and no Docker install path left.

### Added

- `--containers podman|none` (default `podman`): rootless Podman for the agent,
  with `/etc/subuid`/`/etc/subgid` and `uidmap` set up by the installer. The
  agent can `podman run --rm …` as `dsh`; the unit keeps all of its hardening.
- `docs/CONTAINERS.md`: recipes, limits, cleanup and the rootless boundary.

### Changed

- **Penpot runs on Podman.** `--design penpot` (was `--design docker`) starts
  the same compose stack through rootful `podman-compose`; images are fully
  qualified (`docker.io/...`), the old `dsh-design` external network is gone.
  `DESIGN=docker` in an existing `.env` is migrated to `penpot` with a warning.
- `--tier sandbox|privileged` is removed. The unit is always hardened; Docker
  access is no longer a tier and no longer drops `ProtectSystem`.
- The design component (`/system components`, `update.sh --component`) drives
  `podman-compose` instead of `docker compose`.
- CI validates `design/compose.yaml` as YAML instead of running
  `docker compose config`.

### Removed

- `ensure_docker`, the docker apt repository, `docker_ready`/`docker_usable`,
  `DOCKER_REQUIRED`, the docker group and every `docker compose` call.

## 0.2.1-rc.5-0.9.5

Connector feature: Telegram prompts identify their channel; the setup pin moves.

- The agent receives `[via Telegram]` at the start of a Telegram prompt, so it
  can answer with chat steps instead of host commands. Web UI prompts are
  unmarked.

## 0.2.1-rc.5-0.9.4

Connector fix for messages sent during an update; the setup pin moves with it.

- The first Telegram batch after an update now delivers plain prompts and
  attachments instead of refusing all of them. Only commands are refused with
  "send it again", because they refer to the state the update replaced.
- LIMITS and UPDATER describe that split.

## 0.2.1-rc.5-0.9.3

Cleanup release; no behaviour change.

- The installer plan, repair warning and updater comment no longer say
  `/system update all`; the command is `/system update setup`.
- Penpot plugin pinned at `v0.1.2` (docs-only: `/system components`).
- A stale comment in `updater.mjs` and a test comment still described Docker
  mode; both removed.

## 0.2.1-rc.5-0.9.2

Connector fix for the dashboard card; the setup pin moves with it.

- The dashboard **Status** button now shows a workspace/runtime summary
  (sessions, model route, poller, timezone); **Sessions** lists the sessions.
  Both used to return the same dashboard text because `/status` without a
  session was treated as `/sessions` on that surface.
- `/status` on the dashboard no longer prints the session list; docs updated.

## 0.2.1-rc.5-0.9.1

Docs and command names follow the native-only deployment.

- Renamed in the connector (no aliases): `/system update setup`,
  `/system components`, `/dashboard` (was `/setsystem`), `/archived` (was
  `/list archived`); `/about` is gone (`/system status` covers it).
- `/dashboard` posts a button card: workspace actions in a group, deployment
  actions in the bot chat. Deployment buttons are admin-only.
- `/unbind`, `/dashboard` and `/dangerous cleanup` now require the admin account.
- The `update.sh` aliases from 0.9.0 are gone too: only `--check`, `--apply`,
  `--to` and `--tg-connector` remain.
- Setup docs use the new names; the connector release carries the code.

## 0.2.1-rc.5-0.9.0

The update CLI now says what it does; no deployment behaviour changed.

### Changed

- `update.sh` flags: `--check` (was `--self-check`), `--apply` (was `--self`),
  `--to <tag>` (was `--self-to`), `--tg-connector` (was `--plugin`).
  `--yes` is accepted and means the same as `ASSUME_YES=1`.
- `install.sh --status` is gone; `--doctor` is the one spelling for the health
  check. (`update.sh --status` remains the short deployment summary.)
- The deprecated names still work for one release and print a note; the updater
  service now calls `update.sh --to`.
- Docs, CI and examples use the new names.

## 0.2.1-rc.5-0.8.2

Fixes the 0.8.1 tag build and one installer gap it exposed.

### Fixed

- **`DSH_PUBLIC_URL` is an accepted installer answer and lands in `.env`.**
  It was documented as a knob, but the installer neither accepted it in
  `--config` nor wrote it, so a hostname/proxy/loopback deployment silently
  advertised the wrong root. It is read from the environment or the answers
  file, written when set, and removed when empty.
- **The repair tests run as the invoking user.** A CI runner has no `dsh` user,
  so the doctor's `data-owner` check compared the fixture against uid 0 and
  failed every clean-deployment test.

## 0.2.1-rc.5-0.8.1

Fixes the red 0.8.0 tag build; no user-facing behaviour change beyond the probe.

### Fixed

- **The health probe uses the configured bind.** `healthcheck.sh` still picked
  the default-route address first, so a loopback deployment could be reported
  unhealthy while it was serving. It probes `DSH_BIND_IP`, then the default
  route, then `127.0.0.1`.
- **The native smoke answers no longer carry `MODE`** (an unknown key now, which
  aborted the install) and pin `DSH_BIND_IP`/`DSH_PUBLIC_URL` so the run is
  deterministic.
- **The repair tests shim `systemctl`.** A CI runner has the binary but no
  running systemd; the doctor's service check read the machine instead of the
  fixture and failed the suite.

## 0.2.1-rc.5-0.8.0

> **After updating from 0.7.0, run `sudo ./install.sh --yes` once.** This release
> changes the systemd units (resource limits, `dsh-updater.service`
> `Restart=always`), and `update.sh` updates the checkout and the runtime but
> does not rewrite units.

**The Docker deployment mode is gone.** The setup now installs one thing: a
systemd service on this host. Docker is still installed and used for the
optional Penpot design stack, and nothing else. There is no migration path for
an old Docker deployment because there are none left; data is the same directory
tree, so pointing `--dir` at it is enough if one ever reappears.

### Added

- **A CPU/RAM share for the runtime.** The installer asks for a percent of the
  machine (default 30, `0` = unlimited) and writes `MemoryMax`, `CPUQuota` and
  `TasksMax=512` to `dsh.service`. A repair keeps `DSH_RESOURCE_PERCENT`.
- `install.sh --yes` is documented as the unattended path; `--mode` is gone.

### Changed

- `update.sh --self` is the only apply path: snapshot, checkout, install the
  matching DSH globally, prepare as the service user, restart, health gate,
  rollback by checkout + snapshot. No image build, no `self-previous`, no
  compose.
- `scripts/repair.sh` no longer has a Docker branch; it still accepts `--mode`
  for a 0.7.x caller and ignores it.
- `scripts/check-version.mjs` validates `VERSION` and the tag only; the DSH part
  is derived, so there is no Dockerfile or image tag to keep in step.
- `dsh-updater.service` uses `Restart=always`: after a successful apply the
  updater exits 0 to load the checkout it just installed, and `on-failure`
  left it dead until the next boot.
- The entrypoint's defaults and messages use `/srv/dsh/data` paths; the instance
  marker records `native`.
- Docs are written for the one deployment shape; `docs/PARITY.md` is gone.

### Fixed

- The updater reloads after an apply on a native host (see `Restart=always`).
- `install.sh` no longer asks for a deployment mode, and a `--check` run no
  longer reads or writes a container's UID/GID.

## 0.2.1-rc.5-0.7.0

A fixes release plus one feature: the installer can now hold several git
accounts, and it ends with a usable link instead of an origin that answers 401.

### Added

- **Several git accounts from the installer.** It asks for a host, HTTPS or
  SSH, and the credential (a PAT, the token `gh auth login` already stores, or
  a key it can generate and print for the deploy-key page). One account is
  written as `default`; two or more become host-scoped `hosts` entries, and a
  re-run merges instead of replacing. `GIT_PROFILES_FILE` copies a ready
  manifest for unattended installs. The generator learned `hosts`: HTTPS
  accounts get a `[credential "https://<host>"]` section, SSH accounts are
  picked by host through a generated wrapper, so keys no longer collide in one
  global `core.sshCommand`.

### Fixed

- **`--self-to` no longer bypasses the version policy.** The host path checked
  only "newer tag and descendant", so it could cross a DSH line or a product
  major with no flag while `/system update all` and `--self` refused. It now
  enforces the same rule and accepts
  `--i-know-versions-are-incompatible`; the updater passes that flag only after
  its own `/update` check accepted the crossing.
- **A repair keeps the deployed git author.** The prompt defaulted to the
  invoking user's global identity — `root` when the installer ran under `sudo` —
  and rewrote `data/home/.gitconfig` on every run. It now prefers the deployed
  config, then the `SUDO_USER`'s identity, so an ordinary re-run keeps the
  agent's commits as they were.
- **The native generator actually runs.** Node resolves a symlinked entry point
  to its real path, so the CLI check compared `/usr/local/bin/dsh-git-credentials.mjs`
  with the checkout path, concluded "imported, not executed", and exited 0
  without writing anything. It now compares real paths; a regression test runs
  it through a symlink.
- **Native installs link the git credential generator.** `link_bins` never
  created `/usr/local/bin/dsh-git-credentials.mjs`, so on a native host the
  entrypoint's call failed at every boot and no git credentials were applied,
  even with a valid manifest.
- **The sudo re-exec keeps the mode answer.** `MODE`, `TIER` and `DESIGN` are
  passed through, so a native install no longer re-asks the mode with the docker
  default after escalating.

### Changed

- **The install summary prints the signed web URL.** The runtime's `?token=`
  link is read back from its own log; the bare origin (401) is only the fallback
  when the log cannot be read. The summary also says whether Telegram is
  configured, instead of always telling a web-only deployment to send `/web`.
- The compose `updater` service now receives
  `DSH_UPDATE_TIMEOUT_SECONDS` (default 1800), so the apply deadline is tunable
  from `.env` without handing it the whole environment.
- `image-build.yml` builds the updater image too; a tag build checks that the
  matching connector tag exists (`git ls-remote`), the one coupling rule no
  local script could verify.
- `components.json` pins `dsh-penpot-plugin#v0.1.1`, whose release documents the
  setup's design component as the primary install path.

## 0.2.1-rc.5-0.6.4

### Fixed

- **The instance marker was invalid JSON.** An editing pass dropped the `$` in
  `entrypoint.sh`, so the marker read
  `{"id":"…","mode":"native","pid":,"version":"…"}` — no process id, unparseable.
  Nothing failed visibly: the flock guard still held, but the doctor could not
  name the holder (`stale marker from pid ?`) and the connector could not tell
  its own runtime from a foreign one, so every held session fell back to the
  "web UI tab" advice. The pid is now written with `$` and through `%s`, which
  cannot produce invalid JSON even if a value goes missing.
- **The doctor says what an unreadable marker means.** A marker without a pid is
  now a warning that names the fix (`restart dsh.service to rewrite it`) instead
  of a stale-pid message with a question mark.

### Added

- `node --test` now boots the real `entrypoint.sh serve` with stubbed binaries and
  asserts the marker parses, carries this pid and an id, and that a second
  runtime over the same data directory is refused with the holder named. That
  test fails on the broken marker, which is how this was found after release.

## 0.2.1-rc.5-0.6.3

### Fixed

- **The doctor fixture assumed uid 1000.** The installer records the invoking
  user's ids in `.env`, and the doctor compares them with the data directory it
  created; a CI runner is uid **1001**, so the fixture's hardcoded `1000` made
  the ownership check fail on CI while passing locally. The fixture now reads
  `process.getuid()`/`getgid()`, and a new test pins the mismatch itself (a data
  directory owned by another user is a failure, with the expected/actual ids in
  the message).

`v0.2.1-rc.5-0.6.2` fixed the credential helper's YAML dependency and the Docker
daemon assumption; this is the third environment assumption in the same fixture,
and the last one the local machine differs on.

## 0.2.1-rc.5-0.6.2

### Fixed

- **The credential helper no longer needs a YAML library.** `scripts/credentials.mjs`
  resolved `yaml` from the global dsh install, so it worked on a deployment and
  failed in CI (which has no global dsh) — exactly the bootstrap case the helper
  exists for. It now edits the fixed `version`/`refs`/`records` document shape
  directly: values are written as double-quoted YAML scalars, comments and
  `records` survive byte for byte, an unreadable or unversioned document is
  refused instead of rewritten, and a fresh file gets the `version: 1` header the
  runtime requires. Verified against the runtime's own parser.
- **The doctor test no longer reads the machine it runs on.** A CI runner has a
  working Docker daemon, so `docker compose ps` against the throwaway fixture
  answered "no container" and the doctor reported a failure where the test
  expected the "docker is absent" warning. The test shadows `docker` with one
  that is installed but unusable.

`v0.2.1-rc.5-0.6.1` carried the first half of this (the Docker shim) and is
superseded: its CI stayed red on the credential tests. No runtime behaviour
changed in either patch.

## 0.2.1-rc.5-0.6.1

### Fixed

- The new doctor test read the machine it ran on. A CI runner has a working
  Docker daemon, so `docker compose ps` against the throwaway fixture answered
  "no container" and `repair.sh` reported a **failure** where the test expected
  the "docker is absent" warning. The test now shadows `docker` with one that is
  installed but unusable (`docker info` exits 1), which is the contract it was
  written for; the product code is unchanged. Tagged because the setup CI must be
  green for the tag it released.

## 0.2.1-rc.5-0.6.0

The release that makes a repair run safe and makes a second runtime impossible
to leave behind. Both were visible as "model calls stopped working" and "the web
UI lost my workspace" after `systemctl restart` / `docker compose restart`.

### Fixed

- **A repair run keeps the provider key it already has.** `install.sh` prompted
  for `OPENCODE_GO_API_KEY` on every run and wrote the answer to `.env`, while
  the runtime resolves a credential stored by the web UI's Models page *before*
  the environment. One deployment could therefore hold two keys, the older one
  winning, and model calls failed with a credential nobody remembered setting.
  The installer now reads the deployed key and keeps it (a new `--rotate-key`
  asks only when you mean to replace it), writes one key variable per provider
  route, and reconciles an existing `.credentials.yaml` to the `.env` value
  (backup kept, 0600). It also reports a stored key that `.env` does not have.
- **`.env` can no longer contain the same key twice.** A fresh Docker deployment
  copied `.env.example` and then appended the managed values, so the file kept a
  sample `OPENCODE_GO_API_KEY=` near the top and the real one at the bottom —
  the runtime reads the last assignment, which is not the line the file invites
  you to edit. The copy now drops sample assignments and keeps the comments.
- **The installer no longer prompts for mode from a stale file.** `--dir` is
  consulted before the checkout's own `.env` when deciding the deployment mode.

### Added

- **`./install.sh --doctor` and `./update.sh --doctor`** run the same checks in
  both modes, and `--fix` repairs the safe subset: duplicate or CRLF `.env`
  assignments, a world-readable `.env`, a provider key the web UI shadows, a
  duplicated managed block in the profile patch, a data directory owned by the
  wrong user, and a missing `DSH_SETUP_VERSION`. It also reads the workspace
  document the web UI lists: one that does not parse (the registry plugin then
  fails to activate and the UI shows nothing) is a failure naming the snapshot
  that restores it, and a workspace whose directory vanished is a warning. Every install and every
  successful self-update runs it with `--fix`, so a half-broken file is repaired
  instead of reported next time.
- **One runtime per data directory.** The entrypoint takes a kernel lock on
  `data/.runtime.lock` and writes `data/.runtime.json` with its mode and pid. A
  second runtime over the same `data` (a native service beside the Docker stack,
  or two containers from two checkouts) waits 20 s and then refuses to start with
  the holder's mode and pid. That state is the one failure a restart cannot
  clear: each process holds the other's session write handles, the web UIs
  disagree about the workspace list, and Telegram reports "held by another
  client". The doctor reports a live marker from a different mode as a failure.
  The marker carries an instance id, exported to the runtime, because the plugin
  runs in a child process whose pid is not the one in the marker.
- **`docs/PARITY.md`** states the native-first rule and the full table of what is
  identical, what is intentionally different, and how a feature is added so the
  two modes cannot drift silently.

## 0.2.1-rc.5-0.5.1

### Fixed

- The installer test that pins "choosing the design stack installs Docker" read
  the host it ran on: the CI runner has Docker, so the plan said "docker present"
  where the test expected an install. It now shadows `docker` with a failing stub,
  which makes the plan the same everywhere.

## 0.2.1-rc.5-0.5.0

### Added

- **The installer configures git.** The agent commits, and a commit without an
  author fails, so it now asks for the git author name and email (defaulting to
  the host's own `git config`, then to the login user and `user@host`) and writes
  them into the runtime's `~/.gitconfig`.
- **Repository access is asked for, not just documented.** A provider
  (`github`, `gitlab`, `gitea`, `forgejo`, `self-hosted`) and a token are enough
  for the agent to clone and push private repositories: the installer writes
  `secrets/git/profiles.json` (0600, owned by the runtime user) — the manifest
  `docs/GIT.md` describes and `git-credentials.mjs` consumes. Native installs
  keep it at `<dir>/secrets/git` and the unit points `DSH_GIT_SECRETS` there.
- **`scripts/git-profile.sh`** is sourced and tested on its own: JSON escaping,
  the self-hosted host, the 0600 file, a backup on rewrite, and a refusal to
  leave an unparseable manifest behind.
- **Docker is installed when something needs it.** Choosing the Penpot design
  stack installs Docker even in native mode — the runtime stays container-less,
  the stack is not — instead of skipping the stack with a warning while leaving
  the plugin enabled against a backend that does not exist. When Docker is absent
  and *not* needed, the installer offers to install it (default: no).

### Changed

- `git` is installed without asking: both modes need it, and `--no-deps` remains
  the escape hatch for hosts that manage their own packages.
- The install plan now shows `git: Name <email>`, `git auth: github (token stored
  in …)` and the dependency line names git, Docker and Node separately.

### Notes

- `install.example.env` accepts `GIT_AUTHOR_NAME`, `GIT_AUTHOR_EMAIL`,
  `GIT_PROVIDER`, `GIT_HOST` and `GIT_TOKEN` for unattended installs.

## 0.2.1-rc.5-0.4.0

### Added

- **The firewall advisory is actionable from Telegram, not only from a shell.**
  0.3.0 printed the rule at install and update time; a blocked port still needed
  SSH to fix. The updater now answers `/firewall` (GET: the ports this
  deployment serves, their networks and whether ufw allows them) and
  `/firewall allow <port>` (POST: run the fixed rule). The connector renders
  both, and the finished-update report appends the advisory, so the blocked
  state arrives without a `--status` command.

  The privileged call stays bounded: the port must be one the deployment
  already serves from its `.env`, the network is derived from `DSH_BIND_IP`, and
  the only command the updater runs is `ufw allow from <network> to any port
  <port> proto tcp`. Native mode only — docker deployments report
  "nothing to do", because a published port never reaches `INPUT`.

## 0.2.1-rc.5-0.3.0

### Added

- **A native install and update say when ufw would block the web UI.** A
  systemd service is gated by ufw's `INPUT` chain; a published Docker port is
  not, because Docker DNATs it in `nat`/`FORWARD` before `INPUT` is consulted.
  The check is therefore native-only by construction. It names the rule to
  paste, with the network taken from the interface that carries
  `DSH_BIND_IP` instead of a guessed range:

  ```
  sudo ufw allow from 192.168.2.0/24 to any port 4310 proto tcp
  ```

  Nothing is changed: the installer cannot know whether a port should be
  LAN-only, VPN-only or tunnel-only, and a ufw rule outlives `--uninstall`.
  Silent when ufw is absent or inactive, when the bind is loopback, or when a
  rule already allows the port. `--check` run unprivileged (no passwordless
  `sudo`) still reports that ufw is enabled — the enable flag in
  `/etc/ufw/ufw.conf` is world-readable — and says the rules need root rather
  than claiming a port is closed.

  Sites: the install plan before the `Proceed?` prompt, the end of
  `native_apply` for `--yes` runs, and `update.sh`'s `verify` and `status`.

## 0.2.1-rc.5-0.2.2

### Fixed

- **A native install no longer enables the design plugin against a backend that
  cannot exist.** `--design docker` was honoured even in native mode, which has
  no Docker: the Penpot stack was skipped with a warning, but `.env` still said
  `PENPOT_ENABLED=1`, so the plugin mounted and failed on every boot
  (`no Penpot backend available … 1 entry did not activate`). Native now refuses
  the stack up front and says so; the plugin stays off.
- **`verify` only reads the log of the current start.** It grepped the last 200
  lines of the unit's journal, so a plugin failure from a *previous* boot made a
  healthy update report "verification complained" — and kept reporting it on
  every later update. Native uses `ActiveEnterTimestamp`, docker uses
  `--since 2m`.

### Notes

- To enable the design tools later in native mode, point the plugin at an
  existing Penpot (`PENPOT_API_URL`, `PENPOT_ACCESS_TOKEN`, `PENPOT_ENABLED=1`);
  the stack itself is a Docker component.

## 0.2.1-rc.5-0.2.1

### Fixed

- **The unattended install aborted while writing `.env`.** `DSH_TELEGRAM_PUBLISHER_TOKENS`
  was used before it was initialised, and `set -u` turns that into an error at
  the one step `--check` never reaches — so every `--check` stayed green while
  `--yes` failed. It is initialised with the other answers, and a test now
  asserts that every variable `write_env` persists is initialised (the same
  mistake had already happened once with `DSH_ADMIN_USER_ID`).

## 0.2.1-rc.5-0.2.0

### Added

- **The installer asks for publisher bots.** `DSH_TELEGRAM_PUBLISHER_TOKENS`
  existed only in `.env.example`, so a native install — which starts from an
  empty `.env` — never had the line and a new user had no way to discover it.
  It is now asked with the bot token, written to `.env`, accepted in
  `install.example.env`, and the plan reports `bots: main + N publisher(s)`.
  One bot has one budget (~20 messages/minute per group, shared by every topic);
  extra senders multiply it, and each must be a member of the group.
- **The installer says which directory is the deployment.** `curl … | bash`
  leaves the fetched release behind (`~/dsh-setup` by default), and native mode
  installs elsewhere (`/srv/dsh`), so the download looked like the deployment.
  The summary now names it, offers to remove it (default: keep), and
  `--clean-source` removes it without asking. It refuses to remove a checkout
  the deployment updates *from* (a local `git remote`), because that would cut
  `/system update all` off from new releases.

### Notes

- `install.example.env` also documents `DSH_ADMIN_USER_ID`, which was asked for
  but absent from the answers file.

## 0.2.1-rc.5-0.1.2

### Fixed

- The test that guards the root-before-questions order assumed a host without a
  usable Docker, so it failed on CI runners (which have one) while passing
  everywhere else. It now skips when Docker is usable, and the release exists so
  the tag's CI is green.

## 0.2.1-rc.5-0.1.1

### Fixed

- **The sudo re-run asked the mode twice and looped.** The root check sat after
  the mode question, so the answer was lost across the re-exec: it asked again,
  and on a piped stdin every further answer went to a question that had already
  been answered — the install appeared to hang. It now runs *before* any
  question, so nothing is asked twice.
- **`sudo -E` is not portable.** Ubuntu's default sudoers answers "preserving the
  entire environment is not supported, '-E' is ignored", which also dropped the
  answers given as environment variables. The re-run passes them explicitly
  (`sudo env DSH_… bash install.sh`) and attaches stdin to the terminal, so the
  prompts keep working when the script arrived through a pipe.
- **The bootstrap called apt with no packages.** \`==> installing\` with an empty
  list, and an `apt-get install ""` behind it, whenever git and curl were already
  present. It now skips apt entirely in that case.
- Prompts are written to stderr, so they survive a redirected stdout.

## 0.2.1-rc.5-0.1.0

### Added

- **One file installs everything.** `wget -qO- …/install.sh | bash` (or `curl`)
  fetches the newest release into a checkout, then installs it — no `git clone`,
  no manual prerequisites:

  ```sh
  wget -qO- https://raw.githubusercontent.com/vladtsvirko/dsh-tg-docker-setup/main/install.sh | bash
  ```

  The checkout matters: it is what `/system update all` moves between releases
  later. `--ref` pins the tag, `--dir` chooses where it lands
  (`/opt/dsh-setup` as root, `~/dsh-setup` otherwise).
- **Docker is installed when it is missing.** Docker mode installs
  `docker.io` + `docker-compose-v2` from the distro, starts the daemon, and adds
  the invoking user to the `docker` group; if the distro has no usable packages
  (Debian 12, Ubuntu with `universe` off) it falls back to Docker's own apt
  repository. Native mode installs Node 22 from NodeSource instead. The plan
  says which of the two will happen, and `--no-deps` keeps the installer away
  from apt entirely.
- **The questions are asked once.** An install that needs root re-executes itself
  under `sudo` before the first question, for both modes, instead of asking
  everything and then failing on the socket or the systemd unit.
- **`--check` from a lone file shows the whole plan**, not just the bootstrap:
  it fetches a temporary checkout, prints the real plan against the directory
  you asked for, and leaves nothing behind.
- **One confirmation before anything changes**: `Proceed? [Y/n]` after the plan.

### Fixed

- **Prompts work when the script arrives through a pipe.** `read` used to take
  the next line of the script itself, so every question silently took its
  default; prompts now read `/dev/tty` when stdin is not a terminal, and are
  skipped (with the documented defaults) when there is no terminal at all.
- **`[ -r /dev/tty ]` is not a terminal test.** Existence is not use: opening it
  is, which is what CI and cron need to avoid hanging.

### Notes

- `docs/UAT.md` installs with the one-liner in both modes, because that is the
  path a stranger takes.
## 0.2.1-rc.5-0.0.0

Alignment release against DSH `0.2.1-rc.5` (from `0.2.1-rc.2`). The product
part restarts at `0.0.0` for the new DSH line; no setup code changed.

### Changed

- `Dockerfile` pins `DSH_VERSION=0.2.1-rc.5`; `VERSION`, the image tags, the
  AGENTS example and the native installer's `DSH_PKG` default follow.
- The connector is rebuilt against rc.5 and re-tagged; the setup image installs
  that tag through the usual derived ref.

### Added

- `docs/UPSTREAM-WATCH.md` — the daily check for a new DSH release candidate
  (npm `dist-tags` → release notes → tree diff → contract-package byte compare),
  with the per-release plans it produces in `docs/upgrades/`.
- `docs/upgrades/0.2.1-rc.5.md` — the first plan, including the rc.2 → rc.5
  compatibility findings (no contract change; 24 of 294 shipped packages differ).

### Notes

- The model picker follows provider credentials: a route without a usable key is
  hidden, and the `deepseek-official` route follows DeepSeek's published model
  list. Only models the deployment can actually call are offered.

## 0.2.1-rc.2-0.8.0

### Fixed

- **A cross-line update needs the flag on every path.** The updater accepted
  `mode: available` from anyone holding the token and would jump a DSH line or a
  product major without `--i-know-versions-are-incompatible`, which both
  `/system` and `update.sh` require. The request now has to carry
  `"incompatible": true`, and `/target` reports whether a move would cross.
- **`/trial/arm` and `/trial/abandon` respect a running operation**, so a restart
  or a rollback cannot be armed underneath.
- **The rollback point is swapped, not deleted first.** `snapshotStable` removed
  the old snapshot before renaming the new one into place; a crash between the
  two left no rollback point at all.
- **`check-version.mjs` matches whole values.** `includes('image: dsh-backend:0.7.4')`
  also matches `…:0.7.40`, so a release could pass with the wrong image tag.

### Notes

- The connector now sends `incompatible: true` with `mode: available`, which is
  what `/system update all --i-know-versions-are-incompatible` means.

## 0.2.1-rc.2-0.7.4

### Fixed

- **The native smoke job installed a ref its deployment repository did not
  have.** `install.sh` initialises its own git repository and fetches tags, so
  `--ref HEAD` (a commit from the workflow checkout) was never there; the run
  now installs the release tag the workflow was triggered by, and on a branch run
  the latest tag. The PR trigger is gone: a branch ref cannot be installed.

## 0.2.1-rc.2-0.7.3

### Fixed

- **The native smoke job tested the wrong code.** It installed the previous
  release and updated to the new one — but an update is driven by the *installed*
  release, so the 0.7.0 → 0.7.1 → 0.7.2 runs kept executing the older, broken
  update path and failed for that reason alone. The job now installs the release
  it is testing and runs `update.sh --plugin` from the deployment directory,
  which is the same prepare → restart → health path an update takes.

  The three failed runs did their job, though: the 0.7.1 failure was the
  `run_as_service` working directory, fixed in 0.7.2.

## 0.2.1-rc.2-0.7.2

### Fixed

- **Native prepare ran from the wrong directory.** `run_as_service` inherited
  the caller's cwd, so `cd /srv/dsh && ./update.sh --self` — the way the header
  says to run it — invoked `dsh plugin add` in the directory that holds `.env`.
  `dsh` loads the `.env` of its working directory and refuses launch-only keys
  there (`DSH_BIND_IP … export it instead`), so every native update failed to
  prepare and rolled back. It now runs from `data/workspace`, exactly as the
  systemd unit does, with a test that asserts the directory.
- The native smoke workflow prints the update log and the journal when its update
  step fails, instead of only "step failed".

## 0.2.1-rc.2-0.7.1

### Fixed

- **The native smoke workflow had two bugs of its own**, which is why its 0.7.0
  run failed on the first real tag: it probed the runtime on the default port
  4310 while the CI answers pin 4311, and it ran `update.sh` from the checkout
  instead of the deployment directory (where `.env` and `VERSION` live). Both are
  fixed; the tag exists so the released workflow is one that runs green.

## 0.2.1-rc.2-0.7.0

### Added

- **`install.sh` asks who the admin is.** `DSH_ADMIN_USER_ID` is written to
  `.env` (it defaults to the first allowed id) and the plan shows it. Access and
  administration are now separate: one account may update, restart, roll back or
  change plugins.
- **`docs/UPGRADE.md`**: what an upgrade touches, compatible vs crossing, the
  trial and how to confirm or roll it back, a rollback drill you can run while
  nothing is at stake, the recovery table for every stranded state, and the
  upgrade path from 0.4.x.
- **`docs/UAT.md`**: the acceptance run for both modes, with the exact commands
  and the expected output per step.
- **`SECURITY.md` has a credential runbook**: bot token, web sign-in token,
  provider key, updater token and git token — how to revoke each, how to apply
  the replacement, and how to confirm the new one is live.
- **CI on every release tag**: the image is built, and native mode runs a real
  install → update → uninstall (`native-smoke.yml`, also weekly and on PRs that
  touch the installer, the updater or the units).
- `update.test.mjs` runs in CI.

### Fixed

- `README.md` gains "What 1.0 will mean" (the four promises) so the release
  policy is stated where a user meets it.
- An `.env` from an older release is covered by a test: missing keys are filled
  from defaults, and `--check` leaves the file untouched.

## 0.2.1-rc.2-0.6.0

### Fixed

- **A host-only deployment can update.** The updater probed the runtime at
  `DSH_BIND_IP:DSH_PORT` from *inside its own container*, where `127.0.0.1` is
  the updater: the probe answered `000`, the health gate failed and a healthy
  update was rolled back. Docker mode now probes the compose service (`dsh`),
  native mode the bound address, and `DSH_PUBLIC_URL` wins when set.
- **A rollback request can no longer lie.** `/trial/rollback` answered
  `200 {ok:true}` while the supervisor was busy and did nothing, and the
  connector retired the card on that answer. It answers `409`, or `202` when it
  accepts the job, and `/status` reports `busy`.
- **A full `/data` no longer kills the supervisor mid-rollback.** A failing
  state write inside `rollback()` was an unhandled rejection that exited the
  process. It is logged, the runtime still comes back, and the event stays in
  memory and in the log.
- **A hung update job cannot hold the only slot for ever.** `update.sh` and
  component jobs get a deadline (`DSH_UPDATE_TIMEOUT_SECONDS`, default 30
  minutes) and `POST /cancel`. Both signal the whole process group: `SIGTERM`
  to the shell alone left the real work (and its output pipes) alive, so the job
  stayed "building" after a cancel.
- **A native checkout sees new releases.** Its `origin` was the installer's
  directory, so once that clone was gone no new tag was ever fetched. It now
  points at the public remote, falls back to the local path when the fetch
  fails, and says which one it used.
- **`./update.sh --plugin` works in native mode.** A stray `local` outside a
  function made the branch fail under `set -e`.

- **Native updates work again.** `update.sh` ran `$DEPLOY_DIR/dsh-entrypoint`,
  which no installer creates (it links `/usr/local/bin/dsh-entrypoint`), so every
  native update, `update connector` and `--plugin` failed to prepare and rolled
  back. The launcher is now resolved (`DSH_ENTRYPOINT`, then
  `/usr/local/bin/dsh-entrypoint`, then the deployment directory).
- **`/system update all` really moves the connector tag in docker mode.**
  `DSH_SETUP_VERSION` was written only by the installer, and compose's `env_file`
  beats the image's `ENV`, so the entrypoint kept installing the previous
  connector tag. The update now rewrites it (and restores it on rollback).
- **Component changes reach the runtime.** `restart_runtime` used
  `docker compose restart`, which keeps the container environment `env_file`
  produced at create time; it now recreates with `up -d`.
- **A permission error no longer silences a group.** A 400 "not enough rights"
  was classified as "bot is not a member", which marked the bot missing and
  blocked the chat for an hour; the main bot was never re-checked. Only real
  membership failures do that now, and the main bot is reported instead of
  blocked.
- **Rollback snapshots are private.** `backups/self-*.tgz` holds `home/.dsh/git`
  with live git tokens and was world-readable; it is now `0600`.
- **A re-run keeps the deployment's mode.** `MODE` is read from the existing
  `.env` before the prompt, so `./install.sh`/`--yes` on a native host no longer
  falls back to docker and converts it.
- **A re-run applies its changes in native mode.** `systemctl enable --now`
  leaves a running unit alone; an active unit is restarted instead.
- **An exported variable no longer silently overrides `.env`.** The installer
  says so when `KEY` in the environment differs from the deployed value.
- **`127.0.0.1` is honoured in native mode.** The entrypoint always bound the
  default-route address, so a host-only install was still on the LAN.
- **The model default follows the provider** that was chosen, not the default
  provider, so `deepseek-official` no longer gets an opencode-go model.

### Added

- **`update.test.mjs`**: `update.sh` can be sourced and its helpers tested —
  the probe URL for every bind/mode combination, launcher resolution, the tag
  split, and a full docker `--self-to` with Docker stubbed, asserting the
  deployed version is rewritten, the runtime recreated, and both restored when
  the health gate fails.

- **`install.sh --uninstall [--purge]`** stops and removes the deployment, keeps
  `data/`, `.env` and `backups/` unless `--purge` is given, and prints what is
  left (service user, checkout).
- **The installer asks for the provider API key** and writes it under the name
  the chosen route reads (`OPENCODE_GO_API_KEY`/`DEEPSEEK_API_KEY`); the final
  summary says when a key is still missing, in both modes.
- **Native installs get `pnpm` and `--allow-scripts`,** the same two things the
  image installs: without them the Telegram adapter cannot build and the bash
  tool loses its native bindings.
- **The plan warns about web UI exposure** when it binds a non-loopback address:
  the UI is protected only by the sign-in token printed in the startup log.

### Changed

- `docs/LIMITS.md` and `SECURITY.md` describe what the updater can actually
  reach (it joins `default` and `design` to probe those services by name) and
  the new timeout/cancel behaviour instead of "no timeout and no cancel".

- Mode switching is documented as "stops the other mode, does not move data"
  (the two modes have different default directories); the installer stops a
  docker stack in any of the usual directories, not only `--dir`.
