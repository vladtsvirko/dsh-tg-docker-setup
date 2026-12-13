# REA VM

REA is a reverse-engineering tool server. The setup offers it as an optional
component so the agent can inspect APKs, JavaScript/Electron packages, .NET
assemblies, native binaries and websites without installing those tools on the
live host.

The unit of isolation is a **template VM**:

```text
  immutable template  ──clone──►  fresh VM  ──REA MCP over SSH──►  DSH tools
  data/vm/base/rea-template.qcow2   data/vm/runs/rea    mcp__rea_vm__*
```

Every `rea_vm_start` destroys the previous run and clones the template again.
The template is never booted after it is built. The clone is destroyed on
`rea_vm_stop`; the template remains for the next start.

## Install

The installer asks once, on a fresh install:

```text
Install REA VM (none/standard/full)
```

- `none` — no VM, no extra disk use.
- `standard` — REA, JADX, apktool and Chromium. This covers APK/Java,
  JavaScript/Electron and website analysis.
- `full` — standard plus Ghidra 12.2 and JDK 25 for native binaries. It is
  several GB larger and takes longer to build.

There is intentionally no `--rea` flag. Re-run the installer and choose the
option in Customize to change it. An unattended answers file may set
`REA_INSTALL=standard|full|none` for automation; `REA_VM_PROFILE` is derived
from it.

The install:

1. installs `qemu-system-x86`, `qemu-utils` and `cloud-image-utils`;
2. adds the service user to the `kvm` group;
3. builds `data/vm/base/rea-template.qcow2` and its `.json` metadata;
4. installs the local `dsh-rea-vm` Host plugin into the web profile;
5. writes the managed `dsh-rea` block in `profiles/web/cordis.patch.yml`.

The template build is advisory: if it fails, the setup reports it and leaves
REA off. The rest of DSH still installs. Re-run the installer to retry.

## Tools

The plugin exposes five tools (they are always available; the REA tools are
not):

| Tool | Behavior |
|---|---|
| `rea_vm_start` | Destroys any old clone, clones the template, boots it, checks REA, registers the MCP server. |
| `rea_vm_stop` | Withdraws the REA tools, then destroys the clone. |
| `rea_vm_status` | Reports the clone, template and SSH endpoint. |
| `rea_vm_push` | Copies a workspace file to `/work/input` in the clone. |
| `rea_vm_pull` | Copies `/work/output/...` back to `rea-vm-output/` in the session workspace. |

While running, REA appears as `mcp__rea_vm__*`. The default families are
`artifact,android,apktool,flutter` (43 tools, about 24k tokens of schemas).
`full` adds `native,session`. The server is unregistered on stop, so a stopped
VM costs no model context.

The public Bot API limit does not apply here: the VM is local. The MCP transport
is SSH stdio, because REA's server speaks stdio. The guest never mounts the
host workspace; `rea_vm_push`/`rea_vm_pull` are explicit copies.

## Template contents

The standard template contains:

- Debian 13
- Node `22.23.4` (the version REA's engine requires)
- `rea-agents` `7.1.0` at `/opt/rea`
- JADX headless MCP `0.8.0` at `/opt/rea/providers/`
- apktool
- Chromium

The full template adds:

- Temurin JDK 25 at `/opt/jdk-25`
- Ghidra `12.2` at `/opt/ghidra`

No provider key, bot token or host SSH private key is baked into the template.
The clone receives only a per-instance public key through cloud-init.

## Lifecycle and limits

- The VM runs inside `dsh.service`'s cgroup. A runtime restart stops it; the
  template survives. This is intentional: a start is cheap because the clone is
  disposable.
- Default guest: 4 GiB / 4 vCPU (standard), 6 GiB (full), 40 GiB sparse disk.
  `REA_VM_MEMORY` can raise it; do not exceed the service's own memory cap.
- The template lives under `data/vm/base` and is not in the update snapshot.
  `setup.sh uninstall --purge` deletes it.
- Rebuild the template after changing the profile or to pick up a new REA
  version:

  ```sh
  sudo ./scripts/rea-vm-prepare.sh --template rea-template --profile standard \
    --root /srv/dsh/data/vm --service-user dsh --force
  ```

  The script flattens the build disk, boots a verification **clone**, then
  leaves the template read-only. The next start uses it.

## Security

The VM protects the host from the **guest**: a malicious APK, a JADX/Ghidra
bug or a target that runs arbitrary code stays inside the clone. It has no host
filesystem mount and no real credentials.

It does not sandbox the **agent**. The agent still has the host's bash and file
tools, and QEMU user-mode networking lets the guest reach the host/LAN. Do not
put secrets in the VM; for genuinely untrusted targets, restrict egress or run
a separate agent inside the VM. KVM is a strong boundary, not an absolute one.

## Troubleshooting

```sh
sudo ./setup.sh doctor            # checks the template and plugin when enabled
./scripts/rea-vm.sh doctor        # qemu, /dev/kvm, template
./scripts/rea-vm.sh status rea --json
./scripts/rea-vm.sh logs rea -f
```

If the template is missing, `setup.sh doctor` reports it. Re-run the installer
and choose REA again, or rebuild with the command above.
