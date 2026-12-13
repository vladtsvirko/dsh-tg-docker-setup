#!/usr/bin/env bash
# rea-vm — cloned QEMU/KVM VMs for the REA reverse-engineering toolset.
#
# This is the setup's copy of the instance-local VM instrument. It is adapted
# from dsh-vm (same author, same instance) so the setup can create a prepared
# REA template and clone it on demand. The template is immutable: every start
# creates a fresh qcow2 overlay and boots that clone; the template itself is
# never booted after it has been flattened.
#
# The setup ships the REA component behind the interactive installer. The same
# script backs `./setup.sh rea` maintenance and is linked as
# /usr/local/bin/dsh-rea-vm for the Host plugin.
set -euo pipefail
shopt -s nullglob
export LC_ALL=C

VERSION="0.1.0"

SELF="$(readlink -f "${BASH_SOURCE[0]}")"
TOOL_DIR="$(cd "$(dirname "$SELF")" && pwd -P)"
VM_ROOT="${DSH_VM_ROOT:-/srv/dsh/data/vm}"

DEFAULT_BASE_NAME="debian-13"
REA_TEMPLATE="${REA_VM_TEMPLATE:-rea-template}"
DEFAULT_IMAGE_URL="https://cloud.debian.org/images/cloud/trixie/latest/debian-13-genericcloud-amd64.qcow2"
DEFAULT_MEMORY="${DSH_VM_MEMORY:-2G}"
DEFAULT_CPUS="${DSH_VM_CPUS:-2}"
DEFAULT_DISK="${DSH_VM_DISK:-20G}"
DEFAULT_ACCEL="${DSH_VM_ACCEL:-auto}"
DEFAULT_PACKAGES="${DSH_VM_PACKAGES-git curl ca-certificates}"
SSH_USER="${DSH_VM_SSH_USER:-dsh}"
PORT_MIN="${DSH_VM_PORT_MIN:-2222}"
PORT_MAX="${DSH_VM_PORT_MAX:-2299}"
DEFAULT_TIMEOUT="${DSH_VM_WAIT:-900}"

KEY="$VM_ROOT/keys/id_ed25519"
BASE_DIR="$VM_ROOT/base"
RUNS_DIR="$VM_ROOT/runs"
LOCK_FILE="$VM_ROOT/.lock"

SSH_OPTS=(
  # Every clone gets a new host key, and the SSH port is reused. A persistent
  # known_hosts entry would therefore make the next clone look like a changed
  # host and block the wait. The endpoint is loopback-only.
  -o StrictHostKeyChecking=no
  -o UserKnownHostsFile=/dev/null
  -o LogLevel=ERROR
  -o ConnectTimeout=5
  -o ServerAliveInterval=15
)
SCP_OPTS=(
  -o StrictHostKeyChecking=no
  -o UserKnownHostsFile=/dev/null
  -o LogLevel=ERROR
)

log()  { printf '==> %s\n' "$*" >&2; }
warn() { printf 'warning: %s\n' "$*" >&2; }
die()  { printf 'error: %s\n' "$*" >&2; exit 1; }

usage() {
  cat <<'EOF'
rea-vm — disposable cloned QEMU/KVM VMs for the REA toolset

  rea-vm doctor                     check host prerequisites and template
  rea-vm host-setup                 print the one-time root commands
  rea-vm init [--image URL|PATH]    cache the base image and the SSH key
  rea-vm up NAME [options]          boot a clone (creates it on first use)
  rea-vm wait NAME [SECONDS]        wait for SSH and cloud-init
  rea-vm ssh NAME [command...]      interactive shell, or run a command
  rea-vm exec NAME -- COMMAND       run a shell command over SSH
  rea-vm push NAME LOCAL REMOTE     copy a file or directory into the VM
  rea-vm pull NAME REMOTE LOCAL     copy a file or directory out of the VM
  rea-vm list                       list VMs and their state
  rea-vm status NAME [--json]       details for one VM
  rea-vm logs NAME [-f]             boot console (serial) log
  rea-vm reset NAME                 stop, wipe the disk, boot fresh
  rea-vm down NAME [--force]        stop the VM, keep its disk
  rea-vm destroy NAME [--yes]       stop and delete the VM and its disk

up options:
  --memory 2G          guest RAM (default 2G)
  --cpus 2             vCPUs (default 2)
  --disk 20G           overlay disk size (default 20G, sparse)
  --base NAME          cached base image (default debian-13)
  --accel kvm|tcg|auto KVM when available (default auto)
  --publish H:G        forward 127.0.0.1:H to guest port G (repeatable)
  --packages "a b"     cloud-init packages (default "git curl ca-certificates")
  --no-packages        boot minimal, no package installation
  --fresh              discard an existing stopped VM's disk
  --no-wait            return after QEMU starts, do not wait for SSH
  --timeout SECONDS    boot wait budget (default 900)

Environment: DSH_VM_ROOT, DSH_VM_MEMORY, DSH_VM_CPUS, DSH_VM_ACCEL,
DSH_VM_BASE, DSH_VM_PACKAGES, DSH_VM_WAIT, DSH_VM_SSH_USER, DSH_VM_PORT_MIN,
DSH_VM_PORT_MAX.

State lives in /srv/dsh/data/vm; images are not in the update snapshot.
A VM stops when dsh.service restarts (cgroup KillMode=mixed).
EOF
}

KEYS_DIR="$VM_ROOT/keys"

ensure_root() {
  mkdir -p "$VM_ROOT" "$BASE_DIR" "$KEYS_DIR" "$RUNS_DIR"
  chmod 750 "$VM_ROOT" "$BASE_DIR" "$RUNS_DIR" 2>/dev/null || true
  chmod 700 "$KEYS_DIR" 2>/dev/null || true
}

key_init() {
  [ -f "$KEY" ] && return 0
  command -v ssh-keygen >/dev/null 2>&1 || die "missing ssh-keygen (apt install openssh-client)"
  log "generating SSH key: $KEY"
  ssh-keygen -q -t ed25519 -N '' -C "dsh-vm" -f "$KEY"
  chmod 600 "$KEY"
}

require_runtime() {
  local missing=0 c
  for c in qemu-system-x86_64 qemu-img cloud-localds; do
    command -v "$c" >/dev/null 2>&1 || { warn "missing $c — run: dsh-vm host-setup"; missing=1; }
  done
  for c in ssh scp ssh-keygen curl python3; do
    command -v "$c" >/dev/null 2>&1 || { warn "missing $c"; missing=1; }
  done
  [ "$missing" = 0 ] || die "host prerequisites are not installed (dsh-vm doctor)"
}

accel_resolved=""
OPT_PUBLISH=""

resolve_accel() {
  local want="${1:-auto}"
  case "$want" in
    kvm)
      kvm_ok || die "/dev/kvm is not readable/writable by $(id -un) — add the user to the kvm group and restart dsh.service (dsh-vm host-setup)"
      accel_resolved="kvm"
      ;;
    tcg)
      accel_resolved="tcg"
      ;;
    auto)
      if kvm_ok; then accel_resolved="kvm"; else
        warn "/dev/kvm is not accessible; falling back to TCG (slow)"
        accel_resolved="tcg"
      fi
      ;;
    *)
      die "--accel must be kvm, tcg or auto"
      ;;
  esac
}

kvm_ok() { [ -r /dev/kvm ] && [ -w /dev/kvm ]; }

run_dir() { printf '%s/%s' "$RUNS_DIR" "$1"; }

meta_get() {
  local run="$1" key="$2"
  sed -n "s/^${key}=//p" "$run/meta" 2>/dev/null | tail -n 1
}

meta_set() {
  local run="$1" key="$2" value="$3" tmp
  tmp="$run/meta.tmp"
  {
    if [ -f "$run/meta" ]; then grep -v "^${key}=" "$run/meta" || true; fi
    printf '%s=%s\n' "$key" "$value"
  } > "$tmp"
  mv "$tmp" "$run/meta"
}

pid_of() { cat "$1/qemu.pid" 2>/dev/null || true; }

is_running() {
  local pid
  pid="$(pid_of "$1")"
  [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null
}

state_of() {
  local run="$1"
  if [ ! -d "$run" ]; then printf 'absent'; elif is_running "$run"; then printf 'running'; else printf 'stopped'; fi
}

lock_acquire() {
  mkdir -p "$VM_ROOT"
  exec 9>"$LOCK_FILE"
  flock -w "${DSH_VM_LOCK_TIMEOUT:-60}" 9 || die "another dsh-vm operation is running"
}

lock_release() {
  flock -u 9 2>/dev/null || true
  # No stderr redirection here: `exec` with no command applies its redirections
  # to the shell, which would silently send every later log line to /dev/null.
  exec 9>&- || true
}

port_is_free() {
  python3 - "$1" <<'PY' >/dev/null 2>&1
import socket, sys
s = socket.socket()
try:
    s.bind(("127.0.0.1", int(sys.argv[1])))
except OSError:
    sys.exit(1)
finally:
    s.close()
PY
}

port_used_by_run() {
  local port="$1" skip="${2:-}" f
  for f in "$RUNS_DIR"/*/meta; do
    [ -f "$f" ] || continue
    [ "$(dirname "$f")" = "$RUNS_DIR/$skip" ] && continue
    [ "$(sed -n 's/^PORT=//p' "$f" | tail -n 1)" = "$port" ] && return 0
  done
  return 1
}

free_port() {
  local p
  for p in $(seq "$PORT_MIN" "$PORT_MAX"); do
    port_used_by_run "$p" && continue
    if port_is_free "$p"; then printf '%s' "$p"; return 0; fi
  done
  die "no free port in $PORT_MIN-$PORT_MAX"
}

validate_name() {
  local name="$1"
  [[ "$name" =~ ^[a-z0-9][a-z0-9-]{0,30}$ ]] \
    || die "invalid VM name '$name' (lowercase letters, digits, '-', max 31 chars)"
}

require_vm() {
  local name="$1" run
  validate_name "$name"
  run="$(run_dir "$name")"
  [ -d "$run" ] || die "no VM named '$name' (dsh-vm list)"
  printf '%s' "$run"
}

base_path() { printf '%s/%s.qcow2' "$BASE_DIR" "$1"; }

ensure_base() {
  local name="$1" target
  target="$(base_path "$name")"
  [ -f "$target" ] && return 0
  if [ "$name" = "$DEFAULT_BASE_NAME" ]; then
    log "base image missing; downloading $DEFAULT_IMAGE_URL"
    download_image "$DEFAULT_IMAGE_URL" "$target"
    return 0
  fi
  die "base image '$name' not found at $target — run: dsh-vm init --name $name --image <url|path>"
}

download_image() {
  local url="$1" target="$2" tmp="$target.part"
  mkdir -p "$(dirname "$target")"
  rm -f "$tmp"
  if ! curl -fL --retry 3 --connect-timeout 20 --progress-bar -o "$tmp" "$url"; then
    rm -f "$tmp"
    die "download failed: $url"
  fi
  qemu-img info "$tmp" >/dev/null 2>&1 || { rm -f "$tmp"; die "not a disk image: $url"; }
  mv "$tmp" "$target"
  log "base image: $target"
}

disk_format() {
  qemu-img info "$1" | sed -n 's/^file format: //p'
}

build_seed() {
  local run="$1" name="$2" packages="$3" pubkey pkg_lines
  command -v cloud-localds >/dev/null 2>&1 \
    || die "missing cloud-localds (apt install cloud-image-utils)"
  pubkey="$(cat "$KEY.pub")"
  pkg_lines=""
  if [ -n "$packages" ]; then
    pkg_lines=$'package_update: true\npackages:\n'
    for pkg in $packages; do pkg_lines+="  - ${pkg}"$'\n'; done
  else
    pkg_lines=$'package_update: false\n'
  fi
  cat > "$run/user-data" <<EOF
#cloud-config
hostname: ${name}
manage_etc_hosts: true
users:
  - name: ${SSH_USER}
    gecos: dsh vm
    shell: /bin/bash
    lock_passwd: true
    sudo: ALL=(ALL) NOPASSWD:ALL
    ssh_authorized_keys:
      - ${pubkey}
ssh_pwauth: false
disable_root: true
${pkg_lines}growpart:
  mode: auto
  devices: ["/"]
resize_rootfs: true
runcmd:
  - [ sh, -c, "install -d -o ${SSH_USER} -g ${SSH_USER} /work" ]
final_message: "dsh-vm ${name} ready after \$UPTIME seconds"
EOF
  cat > "$run/meta-data" <<EOF
instance-id: dsh-vm-${name}-$(date +%s)-${RANDOM}
local-hostname: ${name}
EOF
  cloud-localds "$run/seed.iso" "$run/user-data" "$run/meta-data"
  chmod 600 "$run/user-data" "$run/meta-data" 2>/dev/null || true
}

create_disk() {
  local base="$1" disk="$2" size="$3" fmt
  fmt="$(disk_format "$base")"
  [ -n "$fmt" ] || die "cannot read base image format: $base"
  qemu-img create -q -f qcow2 -F "$fmt" -b "$base" "$disk" "$size" >/dev/null
}

launch_qemu() {
  local run="$1" name="$2" memory="$3" cpus="$4" accel="$5" port="$6" publish netdev cpu
  publish="$(meta_get "$run" PUBLISH || true)"
  netdev="user,id=net0,hostfwd=tcp:127.0.0.1:${port}-:22"
  if [ -n "$publish" ]; then
    local pair host guest
    local -a _pairs=()
    IFS=',' read -r -a _pairs <<< "$publish"
    for pair in "${_pairs[@]}"; do
      [ -n "$pair" ] || continue
      host="${pair%%:*}"
      guest="${pair##*:}"
      netdev+=",hostfwd=tcp:127.0.0.1:${host}-:${guest}"
    done
  fi
  local accel_arg
  if [ "$accel" = kvm ]; then cpu="host"; accel_arg="kvm"; else cpu="Nehalem"; accel_arg="tcg,thread=multi"; fi
  if ! qemu-system-x86_64 \
      -name "dsh-vm-${name}" \
      -machine "pc,smm=off" \
      -accel "$accel_arg" \
      -cpu "$cpu" \
      -smp "$cpus" \
      -m "$memory" \
      -boot order=c \
      -drive "file=$(run_dir "$name")/disk.qcow2,if=virtio,format=qcow2,cache=writeback,discard=unmap" \
      -drive "file=$(run_dir "$name")/seed.iso,media=cdrom,readonly=on" \
      -netdev "$netdev" \
      -device virtio-net-pci,netdev=net0 \
      -vga none -display none \
      -serial "file:$(run_dir "$name")/console.log" \
      -monitor none \
      -qmp "unix:$(run_dir "$name")/qmp.sock,server=on,wait=off" \
      -pidfile "$(run_dir "$name")/qemu.pid" \
      -daemonize 2>"$run/qemu.err"; then
    warn "qemu failed to start"
    [ -s "$run/qemu.err" ] && cat "$run/qemu.err" >&2
    return 1
  fi
  sleep 1
  if ! is_running "$run"; then
    warn "qemu exited immediately"
    [ -s "$run/qemu.err" ] && cat "$run/qemu.err" >&2
    tail -n 20 "$run/console.log" >&2 2>/dev/null || true
    return 1
  fi
}

ssh_cmd() {
  local run="$1" port
  shift
  port="$(meta_get "$run" PORT)"
  ssh -i "$KEY" -p "$port" "${SSH_OPTS[@]}" "${SSH_USER}@127.0.0.1" "$@"
}

ssh_ready() {
  local run="$1" port
  port="$(meta_get "$run" PORT)"
  ssh -i "$KEY" -p "$port" "${SSH_OPTS[@]}" -o BatchMode=yes -o ConnectTimeout=3 \
    "${SSH_USER}@127.0.0.1" true >/dev/null 2>&1
}

wait_ssh() {
  local run="$1" name="$2" timeout="${3:-$DEFAULT_TIMEOUT}" start=$SECONDS port
  port="$(meta_get "$run" PORT)"
  log "waiting for SSH on 127.0.0.1:${port} (up to ${timeout}s)"
  while (( SECONDS - start < timeout )); do
    if ssh_ready "$run"; then
      log "SSH is up; waiting for cloud-init"
      ssh_cmd "$run" 'timeout 600 cloud-init status --wait >/dev/null 2>&1 || true' || true
      log "VM '$name' is ready"
      return 0
    fi
    if ! is_running "$run"; then
      warn "the VM stopped during boot"
      tail -n 40 "$run/console.log" >&2 2>/dev/null || true
      return 1
    fi
    sleep 2
  done
  warn "timed out after ${timeout}s; the console log is $run/console.log"
  return 1
}

qmp() {
  local run="$1" cmd="$2"
  [ -S "$run/qmp.sock" ] || return 1
  python3 - "$run/qmp.sock" "$cmd" <<'PY' >/dev/null 2>&1
import json, socket, sys
path, cmd = sys.argv[1], sys.argv[2]
s = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
s.settimeout(3)
try:
    s.connect(path)
except OSError:
    sys.exit(1)
f = s.makefile("rwb", buffering=0)
f.readline()
f.write(b'{"execute":"qmp_capabilities"}\n')
f.readline()
f.write(json.dumps({"execute": cmd}).encode() + b"\n")
f.readline()
PY
}

print_vm_banner() {
  local run="$1" name="$2" port
  port="$(meta_get "$run" PORT)"
  cat >&2 <<EOF

vm '$name' is running
  ssh:    dsh-vm ssh $name
  exec:   dsh-vm exec $name -- '<command>'
  port:   127.0.0.1:${port} -> guest :22
  logs:   dsh-vm logs $name -f
  reset:  dsh-vm reset $name     stop: dsh-vm down $name
EOF
}

start_vm() {
  local name="$1" memory="$2" cpus="$3" disk_size="$4" base_name="$5"
  local accel="$6" wait_flag="$7" fresh="$8" packages="$9" timeout="${10:-$DEFAULT_TIMEOUT}"
  local run port fmt

  validate_name "$name"
  [[ "$memory" =~ ^[0-9]+[MmGg]$ ]] || die "--memory must look like 2G or 512M"
  [[ "$cpus" =~ ^[0-9]+$ ]] && [ "$cpus" -ge 1 ] && [ "$cpus" -le 16 ] || die "--cpus must be 1-16"
  [[ "$disk_size" =~ ^[0-9]+[MmGg]$ ]] || die "--disk must look like 20G"

  ensure_root
  key_init
  require_runtime
  ensure_base "$base_name"
  resolve_accel "$accel"

  lock_acquire
  run="$(run_dir "$name")"

  if [ -d "$run" ] && is_running "$run"; then
    lock_release
    die "VM '$name' is already running (dsh-vm status $name)"
  fi

  mkdir -p "$run"
  chmod 750 "$run" 2>/dev/null || true

  if [ "$fresh" = 1 ]; then
    rm -f "$run/disk.qcow2" "$run/seed.iso" "$run/console.log" \
          "$run/qemu.err" "$run/qemu.pid" "$run/qmp.sock"
  fi

  port="$(meta_get "$run" PORT || true)"
  if [ -z "$port" ] || port_used_by_run "$port" "$name" || ! port_is_free "$port"; then
    port="$(free_port)"
  fi

  meta_set "$run" NAME "$name"
  meta_set "$run" PORT "$port"
  meta_set "$run" MEMORY "$memory"
  meta_set "$run" CPUS "$cpus"
  meta_set "$run" DISK "$disk_size"
  meta_set "$run" BASE "$base_name"
  meta_set "$run" ACCEL "$accel_resolved"
  meta_set "$run" PACKAGES "$packages"
  if [ -n "$OPT_PUBLISH" ] || [ ! -f "$run/meta" ] || [ -z "$(meta_get "$run" PUBLISH || true)" ]; then
    meta_set "$run" PUBLISH "$OPT_PUBLISH"
  fi
  local created
  created="$(meta_get "$run" CREATED || true)"
  [ -n "$created" ] || created="$(date -Is)"
  meta_set "$run" CREATED "$created"

  if [ ! -f "$run/disk.qcow2" ]; then
    create_disk "$(base_path "$base_name")" "$run/disk.qcow2" "$disk_size"
  fi
  if [ ! -f "$run/seed.iso" ]; then
    build_seed "$run" "$name" "$packages"
  fi

  if ! launch_qemu "$run" "$name" "$memory" "$cpus" "$accel_resolved" "$port"; then
    lock_release
    die "could not start VM '$name' (see $run/qemu.err)"
  fi

  lock_release

  if [ "$wait_flag" = 1 ]; then
    wait_ssh "$run" "$name" "$timeout" || die "VM '$name' did not become reachable"
  fi
  print_vm_banner "$run" "$name"
}

cmd_doctor() {
  local qemu qimg cld kvm group ready=1 bases="" t
  qemu="$(command -v qemu-system-x86_64 || true)"
  qimg="$(command -v qemu-img || true)"
  cld="$(command -v cloud-localds || true)"
  if kvm_ok; then kvm="yes"; else kvm="no ($(id -un) cannot read/write /dev/kvm)"; fi
  if id -nG 2>/dev/null | grep -qw kvm; then group="member"; else group="not a member"; fi
  echo "host:      $(. /etc/os-release 2>/dev/null; printf '%s %s' "${NAME:-Linux}" "${VERSION_ID:-}")"
  echo "cpu/ram:   $(nproc) cpus, $(awk '/MemTotal/{printf "%.0f GiB", $2/1048576}' /proc/meminfo)"
  if [ -r /sys/fs/cgroup/memory.max ]; then
    t="$(cat /sys/fs/cgroup/memory.max)"
    [ "$t" = max ] || echo "cgroup:    MemoryMax=${t} bytes (the service cap also caps a VM)"
  fi
  echo "qemu:      ${qemu:-MISSING (apt install qemu-system-x86)}"
  echo "qemu-img:  ${qimg:-MISSING (apt install qemu-utils)}"
  echo "cloud-init:${cld:- MISSING (apt install cloud-image-utils)}"
  echo "/dev/kvm:  $kvm"
  echo "kvm group: $group"
  echo "ssh:       $(command -v ssh || echo MISSING)"
  echo "vm root:   $VM_ROOT ($([ -w "$VM_ROOT" ] && echo writable || echo NOT-writable))"
  echo "disk free: $(df -Pk "$VM_ROOT" 2>/dev/null | awk 'NR==2{printf "%.0f GiB", $4/1048576}')"
  for t in "$BASE_DIR"/*.qcow2; do [ -f "$t" ] && bases+="$(basename "$t" .qcow2) "; done
  echo "bases:     ${bases:-none (dsh-vm init)}"
  if [ -f "$(base_path "$REA_TEMPLATE")" ]; then
    echo "template:  $REA_TEMPLATE ($(du -h "$(base_path "$REA_TEMPLATE")" 2>/dev/null | cut -f1))"
  else
    echo "template:  $REA_TEMPLATE MISSING (setup.sh rea install)"
  fi
  [ -n "$qemu" ] && [ -n "$qimg" ] && [ -n "$cld" ] || ready=0
  if [ "$ready" = 1 ]; then
    echo "status:    ready ($([ "$kvm" = yes ] && echo kvm || echo "tcg only — slow"))"
    return 0
  fi
  echo "status:    not ready — run 'dsh-vm host-setup' as root"
  return 1
}

cmd_host_setup() {
  cat <<EOF
# One-time host setup for dsh-vm. Run as root on this host, in one shell.
# It installs QEMU/cloud-init tooling, lets the service user open /dev/kvm,
# and puts dsh-vm on PATH. The last line restarts the runtime, so the current
# agent session ends — run it when that is acceptable.

apt-get update
apt-get install -y --no-install-recommends qemu-system-x86 qemu-utils cloud-image-utils
usermod -aG kvm ${SERVICE_USER:-dsh}
ln -sfn ${SELF} /usr/local/bin/dsh-vm
systemctl restart dsh.service

# Then, as ${SERVICE_USER:-dsh}:
#   dsh-vm doctor
#   dsh-vm init
#   dsh-vm up test --wait
EOF
}

cmd_init() {
  local name="$DEFAULT_BASE_NAME" image="$DEFAULT_IMAGE_URL" force=0 target
  while [ $# -gt 0 ]; do
    case "$1" in
      --name) name="${2:?--name needs a value}"; shift 2 ;;
      --name=*) name="${1#*=}"; shift ;;
      --image) image="${2:?--image needs a value}"; shift 2 ;;
      --image=*) image="${1#*=}"; shift ;;
      --force) force=1; shift ;;
      *) die "unknown init option '$1'" ;;
    esac
  done
  validate_name "$name"
  ensure_root
  key_init
  require_runtime
  target="$(base_path "$name")"
  if [ -f "$target" ] && [ "$force" = 0 ]; then
    log "base image already cached: $target"
    return 0
  fi
  if [ -f "$image" ]; then
    ln -sfn "$(readlink -f "$image")" "$target"
    log "linked base image: $target -> $(readlink -f "$image")"
  else
    download_image "$image" "$target"
  fi
  qemu-img info "$target" | sed -n '1,6p' >&2
}

cmd_up() {
  local name="test" memory="$DEFAULT_MEMORY" cpus="$DEFAULT_CPUS" disk="$DEFAULT_DISK"
  local base="${DSH_VM_BASE:-$DEFAULT_BASE_NAME}" accel="$DEFAULT_ACCEL"
  local packages="$DEFAULT_PACKAGES" wait_flag=1 fresh=0 timeout="$DEFAULT_TIMEOUT"
  local publish="" run_pair
  while [ $# -gt 0 ]; do
    case "$1" in
      --memory) memory="${2:?}"; shift 2 ;;
      --memory=*) memory="${1#*=}"; shift ;;
      --cpus) cpus="${2:?}"; shift 2 ;;
      --cpus=*) cpus="${1#*=}"; shift ;;
      --disk) disk="${2:?}"; shift 2 ;;
      --disk=*) disk="${1#*=}"; shift ;;
      --base) base="${2:?}"; shift 2 ;;
      --base=*) base="${1#*=}"; shift ;;
      --accel) accel="${2:?}"; shift 2 ;;
      --accel=*) accel="${1#*=}"; shift ;;
      --publish) run_pair="${2:?--publish HOST:GUEST}"; shift 2
        [[ "$run_pair" =~ ^[0-9]+:[0-9]+$ ]] || die "--publish wants HOST:GUEST"
        publish+="${publish:+,}${run_pair}" ;;
      --publish=*) run_pair="${1#*=}"
        [[ "$run_pair" =~ ^[0-9]+:[0-9]+$ ]] || die "--publish wants HOST:GUEST"
        publish+="${publish:+,}${run_pair}"; shift ;;
      --packages) packages="${2:?}"; shift 2 ;;
      --packages=*) packages="${1#*=}"; shift ;;
      --no-packages) packages=""; shift ;;
      --fresh) fresh=1; shift ;;
      --no-wait) wait_flag=0; shift ;;
      --wait) wait_flag=1; shift ;;
      --timeout) timeout="${2:?}"; shift 2 ;;
      --timeout=*) timeout="${1#*=}"; shift ;;
      -*) die "unknown up option '$1'" ;;
      *) name="$1"; shift ;;
    esac
  done
  OPT_PUBLISH="$publish"
  start_vm "$name" "$memory" "$cpus" "$disk" "$base" "$accel" "$wait_flag" "$fresh" "$packages" "$timeout"
}

cmd_wait() {
  local name="${1:?usage: dsh-vm wait NAME [SECONDS]}" timeout="${2:-$DEFAULT_TIMEOUT}" run
  shift || true
  run="$(require_vm "$name")"
  wait_ssh "$run" "$name" "$timeout"
}

cmd_ssh() {
  local name="${1:?usage: dsh-vm ssh NAME [command...]}" run port
  shift || true
  run="$(require_vm "$name")"
  is_running "$run" || die "VM '$name' is not running (dsh-vm up $name)"
  port="$(meta_get "$run" PORT)"
  if [ $# -eq 0 ]; then
    ssh -t -i "$KEY" -p "$port" "${SSH_OPTS[@]}" "${SSH_USER}@127.0.0.1"
  else
    ssh -i "$KEY" -p "$port" "${SSH_OPTS[@]}" "${SSH_USER}@127.0.0.1" "$@"
  fi
}

cmd_exec() {
  local name="${1:?usage: dsh-vm exec NAME -- COMMAND}" run
  shift || true
  [ "${1:-}" = "--" ] && shift
  [ $# -gt 0 ] || die "exec needs a command (use -- before it)"
  run="$(require_vm "$name")"
  is_running "$run" || die "VM '$name' is not running (dsh-vm up $name)"
  ssh_cmd "$run" "$*"
}

cmd_push() {
  local name="${1:?usage: dsh-vm push NAME LOCAL REMOTE}" local_path="${2:?}" remote="${3:?}" run port
  run="$(require_vm "$name")"
  port="$(meta_get "$run" PORT)"
  is_running "$run" || die "VM '$name' is not running"
  scp -r -i "$KEY" -P "$port" "${SCP_OPTS[@]}" "$local_path" "${SSH_USER}@127.0.0.1:${remote}"
}

cmd_pull() {
  local name="${1:?usage: dsh-vm pull NAME REMOTE LOCAL}" remote="${2:?}" local_path="${3:?}" run port
  run="$(require_vm "$name")"
  port="$(meta_get "$run" PORT)"
  is_running "$run" || die "VM '$name' is not running"
  scp -r -i "$KEY" -P "$port" "${SCP_OPTS[@]}" "${SSH_USER}@127.0.0.1:${remote}" "$local_path"
}

cmd_list() {
  local run name state port mem cpus created
  printf '%-14s %-8s %-6s %-7s %-5s %s\n' NAME STATE PORT MEM CPUS CREATED
  for run in "$RUNS_DIR"/*/; do
    [ -d "$run" ] || continue
    run="${run%/}"
    name="$(basename "$run")"
    state="$(state_of "$run")"
    port="$(meta_get "$run" PORT)"
    mem="$(meta_get "$run" MEMORY)"
    cpus="$(meta_get "$run" CPUS)"
    created="$(meta_get "$run" CREATED)"
    printf '%-14s %-8s %-6s %-7s %-5s %s\n' "$name" "$state" "${port:--}" "${mem:--}" "${cpus:--}" "${created:--}"
  done
}

cmd_status() {
  local name="" json=0 run state port memory cpus disk base accel created changed
  while [ $# -gt 0 ]; do
    case "$1" in
      --json) json=1; shift ;;
      -*) die "unknown status option '$1'" ;;
      *) name="$1"; shift ;;
    esac
  done
  [ -n "$name" ] || die "usage: rea-vm status NAME [--json]"
  run="$(run_dir "$name")"
  state="$(state_of "$run")"
  if [ "$json" = 1 ]; then
    port=""; memory=""; cpus=""; disk=""; base=""; accel=""; created=""
    if [ -f "$run/meta" ]; then
      port="$(meta_get "$run" PORT)"
      memory="$(meta_get "$run" MEMORY)"
      cpus="$(meta_get "$run" CPUS)"
      disk="$(meta_get "$run" DISK)"
      base="$(meta_get "$run" BASE)"
      accel="$(meta_get "$run" ACCEL)"
      created="$(meta_get "$run" CREATED)"
    fi
    changed=""
    [ -f "$run/disk.qcow2" ] && changed="$(stat -c '%Y' "$run/disk.qcow2" 2>/dev/null || true)"
    printf '{"name":"%s","state":"%s","port":%s,"memory":"%s","cpus":"%s","disk":"%s","base":"%s","accel":"%s","created":"%s","runDir":"%s","console":"%s/console.log","template":"%s"}\n' \
      "$name" "$state" "${port:-null}" "$memory" "$cpus" "$disk" "$base" "$accel" "$created" "$run" "$run" "$(base_path "${base:-$DEFAULT_BASE_NAME}")"
    return 0
  fi
  [ -d "$run" ] || die "VM '$name' does not exist"
  echo "name:      $name"
  echo "state:     $state"
  echo "ssh:       ssh -i $KEY -p $(meta_get "$run" PORT) ${SSH_USER}@127.0.0.1"
  echo "resources: $(meta_get "$run" MEMORY) RAM, $(meta_get "$run" CPUS) vCPU, $(meta_get "$run" DISK) disk"
  echo "base:      $(meta_get "$run" BASE) ($(meta_get "$run" ACCEL))"
  local pub; pub="$(meta_get "$run" PUBLISH || true)"; echo "publish:   ${pub:--}"
  echo "created:   $(meta_get "$run" CREATED)"
  echo "console:   $run/console.log"
  [ -f "$run/disk.qcow2" ] && echo "disk file: $(du -h "$run/disk.qcow2" | cut -f1) on disk"
}

cmd_logs() {
  local name="" follow=0 lines=120
  while [ $# -gt 0 ]; do
    case "$1" in
      -f|--follow) follow=1; shift ;;
      -n) lines="${2:?}"; shift 2 ;;
      *) name="$1"; shift ;;
    esac
  done
  [ -n "$name" ] || die "usage: dsh-vm logs NAME [-f]"
  local run; run="$(require_vm "$name")"
  if [ "$follow" = 1 ]; then tail -n "$lines" -f "$run/console.log"; else tail -n "$lines" "$run/console.log"; fi
}

cmd_down() {
  local name="" force=0 run pid i
  while [ $# -gt 0 ]; do
    case "$1" in
      --force) force=1; shift ;;
      *) name="$1"; shift ;;
    esac
  done
  [ -n "$name" ] || die "usage: dsh-vm down NAME [--force]"
  run="$(require_vm "$name")"
  if ! is_running "$run"; then
    rm -f "$run/qemu.pid" "$run/qmp.sock"
    log "VM '$name' is not running"
    return 0
  fi
  pid="$(pid_of "$run")"
  if [ "$force" = 0 ]; then
    qmp "$run" system_powerdown || ssh_cmd "$run" 'sudo systemctl poweroff' >/dev/null 2>&1 || true
    for ((i = 0; i < 30; i++)); do is_running "$run" || break; sleep 1; done
  fi
  if is_running "$run"; then
    kill -TERM "$pid" 2>/dev/null || true
    for ((i = 0; i < 10; i++)); do is_running "$run" || break; sleep 1; done
  fi
  if is_running "$run"; then kill -KILL "$pid" 2>/dev/null || true; fi
  rm -f "$run/qemu.pid" "$run/qmp.sock"
  log "VM '$name' stopped"
}

cmd_reset() {
  local name="" wait_flag=1 timeout="$DEFAULT_TIMEOUT" run memory cpus disk base accel packages
  while [ $# -gt 0 ]; do
    case "$1" in
      --no-wait) wait_flag=0; shift ;;
      --accel) accel="${2:?}"; shift 2 ;;
      --accel=*) accel="${1#*=}"; shift ;;
      --timeout) timeout="${2:?}"; shift 2 ;;
      *) name="$1"; shift ;;
    esac
  done
  [ -n "$name" ] || die "usage: dsh-vm reset NAME"
  run="$(require_vm "$name")"
  memory="$(meta_get "$run" MEMORY)"; memory="${memory:-$DEFAULT_MEMORY}"
  cpus="$(meta_get "$run" CPUS)"; cpus="${cpus:-$DEFAULT_CPUS}"
  disk="$(meta_get "$run" DISK)"; disk="${disk:-$DEFAULT_DISK}"
  base="$(meta_get "$run" BASE)"; base="${base:-$DEFAULT_BASE_NAME}"
  accel="auto"
  packages="$(meta_get "$run" PACKAGES || true)"
  OPT_PUBLISH="$(meta_get "$run" PUBLISH || true)"
  cmd_down "$name"
  rm -f "$run/disk.qcow2" "$run/seed.iso" "$run/console.log" "$run/qemu.err"
  start_vm "$name" "$memory" "$cpus" "$disk" "$base" "$accel" "$wait_flag" 1 "$packages" "$timeout"
}

cmd_destroy() {
  local name="" yes=0 run
  while [ $# -gt 0 ]; do
    case "$1" in
      --yes|-y) yes=1; shift ;;
      *) name="$1"; shift ;;
    esac
  done
  [ -n "$name" ] || die "usage: dsh-vm destroy NAME [--yes]"
  run="$(require_vm "$name")"
  if [ "$yes" != 1 ]; then
    [ -t 0 ] || die "refusing to delete '$name' without --yes"
    read -r -p "destroy VM '$name' and its disk? [y/N] " answer
    case "$answer" in y|Y|yes|YES) ;; *) die "cancelled" ;; esac
  fi
  cmd_down "$name" --force
  rm -rf "$run"
  log "VM '$name' destroyed"
}

cmd_version() { printf '%s\n' "$VERSION"; }

main() {
  local cmd="${1:-help}"
  shift || true
  case "$cmd" in
    doctor) cmd_doctor "$@" ;;
    host-setup) cmd_host_setup "$@" ;;
    init) cmd_init "$@" ;;
    up|start) cmd_up "$@" ;;
    wait) cmd_wait "$@" ;;
    ssh) cmd_ssh "$@" ;;
    exec) cmd_exec "$@" ;;
    push|put) cmd_push "$@" ;;
    pull|get) cmd_pull "$@" ;;
    list|ls) cmd_list "$@" ;;
    status) cmd_status "$@" ;;
    logs|console) cmd_logs "$@" ;;
    down|stop) cmd_down "$@" ;;
    reset) cmd_reset "$@" ;;
    destroy|rm) cmd_destroy "$@" ;;
    version|--version) cmd_version ;;
    help|-h|--help) usage ;;
    *) die "unknown command '$cmd' (dsh-vm help)" ;;
  esac
}

main "$@"
