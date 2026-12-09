# Setup updates, one tag at a time

There are two entry points to the same update path:

- **`/system update setup`** in the bot control chat — normal operation, no host
  shell. The connector drains all agents, asks the updater service, and reports
  the result to Telegram. See [`UPDATER.md`](UPDATER.md).
- **`./setup.sh update`** on the host — bootstrap, break-glass, or a deliberate
  manual update. It does not require the connector to be healthy.

Both move the **setup checkout** (installer, entrypoint, supervisor, updater,
docs) to a release tag, install the matching DSH, and restart `dsh.service`.
Neither pulls `main`.

```sh
./setup.sh update --check   # fetch tags, show the target and its commits; change nothing
sudo ./setup.sh update    # latest compatible tag, install, health gate, rollback
sudo ./setup.sh update --i-know-versions-are-incompatible   # allow a major/DSH jump
sudo ./setup.sh update --to <newer tag>                        # exact target, used by the updater
```

`--check` exits `0` when there is no newer tag at all, `2` when a newer tag
exists (compatible or only incompatible — it prints which), and `1` on an error.
`--apply` asks for confirmation unless `ASSUME_YES=1`. Run it as root
(`sudo ./setup.sh update`): it writes the root-owned checkout, installs DSH
globally and restarts the unit.

Every successful update ends with the same health check an install runs
(`scripts/repair.sh --fix`, exposed as `./setup.sh doctor`). It catches the
files an update rewrites — `.env`, the profile patch, the stored credential —
so a half-applied change is repaired before the next boot instead of surfacing
as a model call that fails for no visible reason.
`--to` requires the target to be a newer aligned tag and a descendant of the
running one, and it enforces the same compatibility rule as `--apply`: crossing a
DSH line or a product major needs `--i-know-versions-are-incompatible`. The
updater passes that flag only after its own `/update` check accepted the
crossing, so an unattended update cannot cross on its own.

## Tag convention

Tags match `<dsh>-<major>.<minor>.<patch>`, for example
`v0.2.2-rc.5-0.1.2`, and the target must be a descendant of the current one:

```sh
git tag v0.2.2-rc.5-0.1.2
git push origin v0.2.2-rc.5-0.1.2
```

- Product `0.x` is the compatible line; `1.0.0` marks a break.
- The product part resets to `0.0.0` for each new DSH alignment.
- Same product major **and same DSH part** may jump: `0.1.1 → 0.4.2`.
- Crossing a major **or** a DSH line needs
  `--i-know-versions-are-incompatible`; `/system update setup` accepts the same
  explicit flag, but never crosses without it.
- The setup release and the plugin releases are independent. The entrypoint
  installs the recommended plugin specs from `plugins.json` when a package is
  missing and enforces only their `minimum`; it never downgrades a newer
  compatible plugin. See [`VERSIONS.md`](VERSIONS.md).

The checkout must be **on a tag**, not on `main`:

```sh
git describe --tags --exact-match   # must print a tag
```

Ordering is release-aware (`versionsort.suffix=-rc`); a tag on a side branch is
skipped because it is not a descendant of the current one.

## What `--apply` does

1. Refuses a dirty tree, fetches tags, resolves **current tag** and the latest
   **compatible target** (`current_tag`, `newer_tags`, `target_tag`).
2. Shows the commits between them; asks for confirmation.
3. Snapshots the setup-owned state under `data/home` (profiles, sessions,
   attachments, skills, storages, `dsh-setup`, plugins, connector state, the
   small config files and the pnpm store) plus `data/supervisor` to
   `backups/self-<stamp>.tgz`, and keeps one snapshot. `data/workspace`,
   toolchain caches, rootless Podman storage and AVD disks are never captured.
4. Checks out the target tag (detached HEAD). The old runtime keeps running.
5. Writes `DSH_SETUP_VERSION` into `.env` and installs
   `@deepseek-ai/dsh@<DSH part>` globally when the installed version differs.
6. Runs the entrypoint's prepare step as the service user, which installs any
   missing plugin and raises an installed plugin only when it is below the new
   `minimum`.
7. Restarts `dsh.service`, then waits for the health gate: the unit active **and**
   the web port answering.
8. Runs the usual `verify` checks (web answers, recent plugin warnings) and the
   doctor (`scripts/repair.sh --fix`).
9. On a health-gate failure: restores the snapshot, checks the previous tag
   out, rewrites `DSH_SETUP_VERSION`, restarts, and verifies the rollback. If
   the rollback fails too, the snapshot path is printed for recovery.

The previous release is a tag plus the data snapshot.

## Limits

- One `backups/self-*.tgz` snapshot (setup-owned home state + supervisor), not
  a history. Host/session data — toolchain caches, rootless Podman storage,
  AVDs and `data/workspace` — is not captured or rolled back; back it up
  separately if it matters. Data migrations are not undone by a tag rollback;
  restore the snapshot if the old runtime cannot read the new state.
- `data/workspace` is never snapshotted or restored. Changes a failed deployment
  made there are not undone, and files written there after the snapshot survive a
  rollback.
- `/system update setup` has a job deadline: the updater stops a job that runs
  longer than `DSH_UPDATE_TIMEOUT_SECONDS` (default 30 minutes) with `SIGTERM`,
  then `SIGKILL` after ten seconds, and `/system cancel` stops a running job.
  The card's **Cancel** button exists only while it is still draining. A stuck
  session blocks the drain, not the apply. `/system rollback` is a profile
  rollback, not a setup-tag rollback.
- A host `--apply` needs a root shell. The normal path is the updater service,
  which reaches `127.0.0.1:8787` with the token from `.env`. See
  [`LIMITS.md`](LIMITS.md).
- The updater's code is the checkout it runs. A setup update changes that code
  on its next start; a change to the updater's **unit** needs
  `sudo ./setup.sh --yes`.
- A crash of the updater mid-apply is not automatically resumed. The result
  file, checkout and snapshot are the recovery inputs.
