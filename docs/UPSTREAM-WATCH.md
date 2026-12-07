# Nightly upstream watch (DSH scheduled task)

A DSH session schedule runs one agent turn every night at 03:00 Europe/Minsk.
The model does the job: it asks npm whether a newer DSH release exists, checks
the setup and both plugin integrations, writes the two reports, prepares the
setup version bump, reviews the evidence against the upstream release notes and
migration guides, and commits the result on a local branch. It never pushes,
tags, merges, installs or runs `setup.sh`.

| | |
|---|---|
| Schedule | daily 03:00 Europe/Minsk, DSH session schedule (id `schedule-a17c464d-c709-40d3-a7c9-25377bbd6c3b`) |
| Model | this session; the prompt is below |
| Evidence engine | `scripts/upstream-watch.mjs` |
| Reports | `docs/TG-CONNECTOR-INCOMPATIBILITIES.md`, `docs/PENPOT-PLUGIN-INCOMPATIBILITIES.md` |
| Prepared release | `VERSION` → `<new DSH>-0.0.0`, the docs that name the current tag, a `CHANGELOG` section |
| Commit | local branch `nightly/dsh-<target>`; not pushed |
| No-op | pinned == newest stable/RC → one line, no files |

`VERSION` is `<dsh>-<product>`: for `0.2.1-rc.5-0.18.1` the DSH part is
`0.2.1-rc.5`. `setup.sh` installs exactly that version; there is no separate
pin. Only stable and `-rc.` releases are targets — alphas are context, never a
reason to move.

## What the task does

1. Reads this page, then runs `node scripts/upstream-watch.mjs --check`.
   No newer release: reply in one line and stop.
2. If the branch `nightly/dsh-<target>` already exists, reports “already
   prepared” and stops. Otherwise creates a temporary git worktree from `main`
   on that branch, so the main checkout is never touched.
3. Runs `node scripts/upstream-watch.mjs --prepare --deep` in the worktree.
   That writes the two reports, moves `VERSION` to `<target>-0.0.0`, updates
   the docs that name the old tag and inserts a `CHANGELOG.md` draft.
4. Reviews the reports against the upstream evidence: it fetches the release
   notes and the upgrade guides the report links, then adds concrete UAT notes
   and corrects anything the static checks missed.
5. Replaces the generic changelog paragraph with a short, real summary.
6. Runs the test suite and the shell syntax checks.
7. Commits the prepared release on `nightly/dsh-<target>` and removes the
   worktree. The branch stays in the main repository for review.
8. Replies with the target, setup version, both verdicts, hard breaks, the
   branch and commit, and any decision a human has to make.

## What the evidence engine checks

`scripts/upstream-watch.mjs` reads published tarballs rather than source diffs,
so a release that only bumps versions is not a finding.

**Setup**

- `@deepseek-ai/dsh` tarball diff: runtime files under `lib/`, the `bin`, and
  what the package now ships.
- The CLI surface the setup calls: `allow-version`, `version-exemptions`,
  `--accept-risk`, `--dsh-version` must still appear in the published `lib/`.
- `dsh --version` output shape and `dsh plugin version-exemptions` answer
  (with `--deep`; it installs the target into a throwaway `DSH_HOME`).
- The config catalog: `@deepseek-ai/dsh-agent-default-model` still exposes
  `provider` and `model`, the two keys the entrypoint writes.
- The cordis range, `dsh-plugin-manager` and `dsh-app-boot` diffs.

**Each integration** — the connector and the Penpot plugin, at both the
catalog `spec` and npm `latest` (a suggested bot install resolves `latest`, a
fresh install uses `spec`):

- Every `@deepseek-ai/*` peer range admits the target (prereleases included,
  the way the loader evaluates them), and the peer package is published at the
  target.
- The client side still exists: `exports["./client"]` resolves inside the
  tarball, the `dsh.client.inject` packages are published at the target, and
  the `plugins.row.config` registration glue is present.
- The bundle patch named by `dsh.bundle.patch` is in the tarball.
- Tarball diff of every `@deepseek-ai/*` package the bundle imports: added,
  removed and changed files, runtime files, and whether the public `.d.ts`
  surface moved.

**Upstream context**

- Release notes between the pinned and target release (English block).
- Upgrade-guide directory names for the releases in range, linked.

## Verdicts

| Verdict | Meaning | What to do |
|---|---|---|
| **blocked** | A hard check failed: a peer range rejects the target, a required package is missing, the client bundle or patch is gone, or the CLI check failed. | Fix the plugin/setup first; do not merge the prepared version. |
| **needs review** | No hard break, but a package the integration imports changed, or its public types moved. | Exercise the integration on the new runtime (UAT). |
| **compatible** | No contract change found for this integration. | Still run the normal release checks before merging. |

The setup’s own checks are repeated in both reports because `setup.sh` installs
the runtime and writes the profile patch before either plugin loads.

## The prepared branch

The task commits locally and does not push: this host has no GitHub
credentials. Review it as root:

```sh
git log --oneline --decorate -3 nightly/dsh-0.2.2-rc.5
git show --stat nightly/dsh-0.2.2-rc.5
git diff main...nightly/dsh-0.2.2-rc.5
```

Read both reports, run the UAT they call out, then merge and tag per
`AGENTS.md`:

```sh
git switch main
git merge --no-ff nightly/dsh-0.2.2-rc.5
git push origin main
git tag v0.2.2-rc.5-0.0.0
git push origin v0.2.2-rc.5-0.0.0
```

If the release is unusable, delete the branch and the next run starts clean.

## Running it manually

```sh
node scripts/upstream-watch.mjs --check                 # newest target, no writes
node scripts/upstream-watch.mjs --check --deep --out-dir /tmp/watch
node scripts/upstream-watch.mjs --prepare --target 0.2.2-rc.5
node --test upstream-watch.test.mjs
```

`--prepare` refuses a dirty working tree (`--allow-dirty` overrides it for an
experiment). `--check` only reads the registry, the GitHub API and a temporary
directory. `--deep` is slower because it lets `npx` install the target runtime.

## Recreating the schedule

A session schedule is lost when this session is reset or the host is rebuilt.
If it is gone, ask in chat to recreate it with this prompt and the same cron:

```
Nightly DSH upstream watch. Work in
/srv/dsh/data/workspace/dsh-setup/dsh-tg-docker-setup. Read
docs/UPSTREAM-WATCH.md first; it is the procedure and the rules.

If a newer DSH stable or -rc. release exists than the one pinned in VERSION,
prepare the next setup release and commit it locally on branch
nightly/dsh-<target>, with two compatibility reports:
docs/TG-CONNECTOR-INCOMPATIBILITIES.md and
docs/PENPOT-PLUGIN-INCOMPATIBILITIES.md.
Do not push, tag, merge, install anything, or run setup.sh on this host.

1. Run `node scripts/upstream-watch.mjs --check`. If it reports no new
   release, reply in one line and stop.
2. If branch nightly/dsh-<target> already exists, report "already prepared"
   and stop; do not overwrite it. Otherwise use a throwaway worktree so the
   main checkout is never touched:
   git worktree remove --force /tmp/dsh-watch 2>/dev/null || true
   rm -rf /tmp/dsh-watch
   git worktree add -b nightly/dsh-<target> /tmp/dsh-watch main
3. Run `cd /tmp/dsh-watch && node scripts/upstream-watch.mjs --prepare --deep`. It writes both
   reports, moves VERSION to <target>-0.0.0, updates the docs that name the
   old tag, and inserts a CHANGELOG draft.
4. Review the reports against the upstream evidence. Fetch the release notes
   and the upgrade guides linked in the report; add concrete, specific UAT
   notes to "Needs review / UAT" and correct anything the static checks got
   wrong. The reports are the deliverable; do not leave generic text.
5. Replace the generic CHANGELOG paragraph with a real 2-4 bullet summary of
   what this DSH line changes for the setup and the two integrations.
6. Run `node --test *.test.mjs`, `bash -n setup.sh entrypoint.sh
   healthcheck.sh scripts/*.sh`, and
   `GITHUB_REF_NAME="v$(cat VERSION)" node scripts/check-version.mjs`.
7. Commit everything on nightly/dsh-<target> with message
   `Nightly: prepare setup for DSH <target>`, then `cd` back to the main
   checkout and remove the worktree with `git worktree remove /tmp/dsh-watch`.
8. Reply with: target, setup version, both verdicts, hard breaks (or none),
   branch + commit hash, and any decision the human must make. Keep it under
   20 lines.

If a step fails, stop and report the blocker; never clean or reset the user's
checkout, and never run setup.sh.
```

Create it with `schedule_create` and `cron: 0 3 * * *`, time zone
`Europe/Minsk`.

## Limits

The checks are static plus a CLI smoke. They prove that the published
contracts still exist and that the target CLI answers; they do **not** boot
the web UI, load either plugin, or exercise Telegram or Penpot. The UAT list in
the reports is derived from what changed, and a human still has to run it.

The model adds judgement — release-note reading, guide reading, changelog
prose, UAT specifics — but it cannot prove runtime behaviour either. The
prepared branch is a starting point, not a release.
