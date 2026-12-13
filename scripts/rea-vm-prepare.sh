#!/usr/bin/env bash
# Build the immutable REA template used by the dsh-rea-vm plugin.
#
# The build VM is disposable. The result is a flattened qcow2 stored in the
# base cache; every runtime start creates a fresh overlay from it. The template
# is never booted after this script finishes.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
VM="${HERE}/rea-vm.sh"
ROOT="${DSH_VM_ROOT:-/srv/dsh/data/vm}"
TEMPLATE="${REA_VM_TEMPLATE:-rea-template}"
PROFILE="${REA_VM_PROFILE:-standard}"
SERVICE_USER="${SERVICE_USER:-dsh}"
MEMORY="${REA_VM_BUILD_MEMORY:-4G}"
CPUS="${REA_VM_BUILD_CPUS:-4}"
DISK="${REA_VM_BUILD_DISK:-40G}"
BUILD_NAME="${REA_VM_BUILD_NAME:-rea-template-build}"
VERIFY_NAME="${REA_VM_VERIFY_NAME:-rea-template-verify}"
FORCE=0

log()  { printf '==> %s\n' "$*" >&2; }
warn() { printf '[!] %s\n' "$*" >&2; }
die()  { printf '[x] %s\n' "$*" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --template) TEMPLATE="${2:?}"; shift 2 ;;
    --profile) PROFILE="${2:?}"; shift 2 ;;
    --root) ROOT="${2:?}"; shift 2 ;;
    --service-user) SERVICE_USER="${2:?}"; shift 2 ;;
    --force) FORCE=1; shift ;;
    -*) die "unknown option '$1'" ;;
    *) die "unexpected argument '$1'" ;;
  esac
done

case "$PROFILE" in
  standard|full) ;;
  *) die "--profile must be standard or full" ;;
esac

[ -x "$VM" ] || die "rea-vm.sh is missing beside this script"
[ "$ROOT" != / ] || die "refusing to use / as the VM root"

export DSH_VM_ROOT="$ROOT"
export REA_VM_TEMPLATE="$TEMPLATE"

base="$ROOT/base/${TEMPLATE}.qcow2"
if [ -e "$base" ] && [ "$FORCE" != 1 ]; then
  log "template already exists: $base (use --force to rebuild)"
  exit 0
fi

command -v qemu-system-x86_64 >/dev/null 2>&1 || die "qemu-system-x86_64 is missing"
command -v qemu-img >/dev/null 2>&1 || die "qemu-img is missing"
command -v cloud-localds >/dev/null 2>&1 || die "cloud-localds is missing"
[ -r /dev/kvm ] || warn "KVM is not readable; the template build will use slow TCG emulation"

mkdir -p "$ROOT/base" "$ROOT/runs" "$ROOT/keys"
avail_mb="$(df -Pk "$ROOT" | awk 'NR == 2 { print int($4 / 1024) }')"
need_mb=6000
[ "$PROFILE" = full ] && need_mb=10000
if [ -n "$avail_mb" ] && [ "$avail_mb" -lt "$need_mb" ]; then
  die "not enough disk under $ROOT: ${avail_mb} MiB free, ${need_mb} MiB needed"
fi

cleanup() {
  "$VM" down "$BUILD_NAME" --force >/dev/null 2>&1 || true
  "$VM" down "$VERIFY_NAME" --force >/dev/null 2>&1 || true
}
trap cleanup EXIT

log "preparing the Debian base image"
"$VM" init --name debian-13

log "starting disposable build VM ($PROFILE)"
"$VM" destroy "$BUILD_NAME" --yes >/dev/null 2>&1 || true
"$VM" destroy "$VERIFY_NAME" --yes >/dev/null 2>&1 || true
"$VM" up "$BUILD_NAME" --base debian-13 --memory "$MEMORY" --cpus "$CPUS" \
  --disk "$DISK" --no-packages --wait --timeout 600

log "provisioning REA inside the build VM"
"$VM" push "$BUILD_NAME" "$HERE/rea-vm-provision.sh" /work/rea-vm-provision.sh
if ! "$VM" exec "$BUILD_NAME" -- \
    "sudo REA_VM_PROFILE='$PROFILE' bash /work/rea-vm-provision.sh"; then
  "$VM" exec "$BUILD_NAME" -- "sudo tail -n 120 /var/log/rea-vm-provision.log" 2>/dev/null || true
  die "REA provisioning failed"
fi

log "shutting down the build VM"
"$VM" exec "$BUILD_NAME" -- "sudo poweroff" >/dev/null 2>&1 || true
"$VM" down "$BUILD_NAME" --force

build_disk="$ROOT/runs/$BUILD_NAME/disk.qcow2"
[ -f "$build_disk" ] || die "build disk is missing: $build_disk"

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
flat="$ROOT/base/${TEMPLATE}-${stamp}.qcow2"
log "flattening the template to $flat"
qemu-img convert -f qcow2 -O qcow2 "$build_disk" "$flat"
chmod 0444 "$flat"
[ "$(id -u)" = 0 ] && chown root:root "$flat" || true
ln -sfn "$flat" "$base"
# A rebuild should not accumulate 2-6 GB templates in the base cache.
find "$ROOT/base" -maxdepth 1 -type f -name "${TEMPLATE}-*.qcow2" \
  ! -name "$(basename "$flat")" -delete 2>/dev/null || true
cat >"$ROOT/base/${TEMPLATE}.json" <<EOF
{"template":"${TEMPLATE}","profile":"${PROFILE}","image":"$(basename "$flat")","built_at":"$(date -u +%Y-%m-%dT%H:%M:%SZ)","rea_version":"${REA_VERSION:-7.1.0}"}
EOF
chmod 0444 "$ROOT/base/${TEMPLATE}.json"
[ "$(id -u)" = 0 ] && chown root:root "$ROOT/base/${TEMPLATE}.json" 2>/dev/null || true

"$VM" destroy "$BUILD_NAME" --yes >/dev/null 2>&1 || true
if [ "$(id -u)" = 0 ]; then
  chown -R "$SERVICE_USER:$SERVICE_USER" "$ROOT/keys" "$ROOT/runs" "$ROOT/base" 2>/dev/null || true
fi
# The template itself stays root-owned and read-only even though its directory
# is writable by the service user.
[ "$(id -u)" = 0 ] && chown root:root "$flat" 2>/dev/null || true
chmod 0444 "$flat" 2>/dev/null || true

log "verifying a fresh clone (the template is never booted)"
"$VM" up "$VERIFY_NAME" --base "$TEMPLATE" --memory "$MEMORY" --cpus "$CPUS" \
  --disk "$DISK" --no-packages --wait --timeout 600
if ! "$VM" exec "$VERIFY_NAME" -- 'cat /etc/rea-vm.json && /usr/local/bin/rea --version'; then
  "$VM" destroy "$VERIFY_NAME" --yes >/dev/null 2>&1 || true
  die "the cloned template did not pass the REA health check"
fi
"$VM" destroy "$VERIFY_NAME" --yes >/dev/null 2>&1 || true

log "template ready: $base ($(du -h "$flat" | cut -f1), profile $PROFILE)"
