# REA VM

This bundle adds five tools that manage a disposable reverse-engineering
environment:

- `rea_vm_start` clones the prepared REA template and starts a fresh VM.
- `rea_vm_stop` removes the REA tools and destroys the clone.
- `rea_vm_status` reports the VM and its template.
- `rea_vm_push` copies a workspace file into the VM.
- `rea_vm_pull` copies an analysis result back into the workspace.

The template is immutable. Every start creates a new qcow2 overlay; the
template itself is never booted. This is deliberately different from a
long-lived diagnostic VM: a crash or a malicious target only affects the
clone, and the next start is clean.

The REA MCP server runs inside the guest and is exposed over SSH stdio. The
tool families are scoped when the server is registered, so a stopped VM costs
no model context. The VM has no host filesystem mount.

Limits: the VM lives inside the DSH service cgroup and stops when the runtime
restarts. The default 6 GiB / 4 vCPU guest is sized for JADX, Chromium and
Ghidra; do not start it while another large build is running. The guest can
reach the network through QEMU user-mode NAT, so do not put secrets in it.
