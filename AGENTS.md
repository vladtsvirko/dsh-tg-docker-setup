# Release and version rules

Three artifacts, two release tracks. The setup is released as one unit with
DSH; each plugin is released on its own and tracked by the setup's `plugins.json`.

```
setup VERSION:  0.3.0-rc.1-0.2.0        tag v0.3.0-rc.1-0.2.0
connector:      0.26.0                    tag v0.26.0
penpot plugin:  0.11.0                     tag v0.11.0
```

- The DSH part is the runtime the setup release installs. It is the prefix of
  `VERSION`; `setup.sh` installs `@deepseek-ai/dsh@<DSH part>`. There is no
  image and no `.env` DSH pin.
- The setup product part starts at `0.0.0` for each new DSH alignment; patch =
  fix, minor = compatible feature, **major = breaking**. `0.x` is the compatible
  line; never ship a breaking change as `0.x`. The compatibility promise covers
  commands, configuration and data, not the deployment shape: while the project
  is pre-1.0 and single-operator, dropping a deployment mode is a minor, and the
  CHANGELOG says so in the first paragraph.
- Same product major **and the same DSH part**: updates may jump between setup
  releases.
- Different product major **or a different DSH part**: only with the explicit
  `--i-know-versions-are-incompatible` flag. Both `/system update setup` and
  `setup.sh update` accept it; neither crosses without it.
- Tags are immutable. `VERSION`, the tag and the `AGENTS.md` example move
  together.
- **Plugins are independent.** `plugins.json` carries an exact npm `spec` (the
  registry-unreachable fallback), a GitHub `fallback` of the same release, and a
  `minimum` for the connector and the Penpot plugin. A suggested install
  resolves npm `latest` at install time and pins the installed version; a boot
  only forces a reinstall when the installed version is below the minimum. A
  newer compatible version installed from the bot stays installed. A setup
  release does **not** need a matching connector or plugin tag, and a plugin
  release does **not** need a setup release.
- The setup never derives a plugin spec from `VERSION`. A setup release that
  needs a newer plugin raises `minimum`; that is the only coupling left.
- **`DSH_PLUGINS=ui` is the exception to all of the above.** A deployment that
  sets it installs neither plugin and does not pin or patch them: both are
  installed and configured from the Plugins page, where each bundle carries its
  own configuration form. `plugins.json` is the setup-managed mode's fallback
  and floor only.

## Release checklist

1. Align the DSH part in `VERSION` to the tested DSH release; reset the product
   part to `0.0.0` when the DSH part changes. Bump the product for setup changes.
2. Update `VERSION`, the `AGENTS.md` example, README compatibility notes,
   `docs/VERSIONS.md` and any doc that names the current tag
   (`docs/UAT.md`, `docs/SELF-UPDATE.md`).
3. If the release depends on newer plugin behaviour, bump the plugin's
   `minimum` in `plugins.json`; `spec`/`fallback` should name a published release
   (they are the registry fallback, not the install target). Do not add a matching plugin tag requirement to CI.
4. Run `node --test *.test.mjs`, `bash -n setup.sh entrypoint.sh
   healthcheck.sh scripts/repair.sh`, and
   `node scripts/check-version.mjs` with `GITHUB_REF_NAME=v<VERSION>`.
   `node scripts/plugin-preflight.mjs` checks the sibling versions against
   `plugins.json`; after publishing the plugins, `--remote` proves the npm version and tag exist.
5. Commit, tag and push the setup. CI runs `scripts/check-version.mjs`; it does
   not look for a connector tag.

The connector and Penpot plugin have their own `AGENTS.md` and release
checklists. Publish them first when the setup's `spec` changes; a plugin release
alone is picked up by `/system update connector` and `/system update penpot`.

The optional REA VM is a **setup-owned component**, not a fourth plugin release:
its source lives in `components/dsh-rea-vm/`, its launcher in
`scripts/rea-vm.sh`, and its built template under `data/vm` (never in git).
Bump `components/dsh-rea-vm/package.json` when its code changes; the entrypoint
reinstalls the local package on the next boot. The template is rebuilt by the
interactive installer or `scripts/rea-vm-prepare.sh`, not by a plugin publish.

`/system update setup` is the normal no-SSH path: it drains agents, then the
`updater` service runs `setup.sh update --to <target>`, which checks out,
installs and restarts the service, and rolls back on a failed health gate. The
host `./setup.sh update` path remains for bootstrap, break-glass, or a
deliberate manual update. The runtime has no privileged access; the updater is
the only component that restarts it.
