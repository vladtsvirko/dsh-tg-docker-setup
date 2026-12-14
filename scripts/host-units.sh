#!/usr/bin/env bash
#
# Write the host fragments that make setup-owned services survive a reboot.
#
# This script only writes files: the caller decides when to run
# `systemctl daemon-reload` and enable a unit. Keeping the templates here means
# a fresh install, a component command and `scripts/repair.sh` all write the
# same files, and an update from an older setup.sh can install a new release's
# fragments through the new repair script.
#
# Usage:
#   host-units.sh dsh-runtime-dir <service-user> [--unit-dir DIR]
#   host-units.sh dsh-runtime-dir-remove [--unit-dir DIR]
#   host-units.sh needrestart-dsh [--conf-dir DIR]
#   host-units.sh needrestart-remove [--conf-dir DIR]
#   host-units.sh penpot-unit <compose-dir> [--unit-dir DIR]
#   host-units.sh penpot-remove [--unit-dir DIR]
#
# Covered by host-units.test.mjs and exercised by the setup VM test.
set -euo pipefail

usage() {
  cat >&2 <<'EOF'
usage: host-units.sh <command> [options]
  dsh-runtime-dir <service-user> [--unit-dir DIR]
  dsh-runtime-dir-remove [--unit-dir DIR]
  needrestart-dsh [--conf-dir DIR]
  needrestart-remove [--conf-dir DIR]
  penpot-unit <compose-dir> [--unit-dir DIR]
  penpot-remove [--unit-dir DIR]
EOF
  exit 2
}

die() {
  printf 'host-units: %s\n' "$*" >&2
  exit 1
}

[ "$#" -gt 0 ] || usage
command="$1"; shift
unit_dir=/etc/systemd/system
conf_dir=/etc/needrestart/conf.d
positional=()

while [ "$#" -gt 0 ]; do
  case "$1" in
    --unit-dir)
      [ "$#" -ge 2 ] || die "--unit-dir needs a value"
      unit_dir="$2"; shift 2 ;;
    --unit-dir=*) unit_dir="${1#*=}"; shift ;;
    --conf-dir)
      [ "$#" -ge 2 ] || die "--conf-dir needs a value"
      conf_dir="$2"; shift 2 ;;
    --conf-dir=*) conf_dir="${1#*=}"; shift ;;
    -h|--help) usage ;;
    --) shift; positional+=("$@"); break ;;
    -*) die "unknown option: $1" ;;
    *) positional+=("$1"); shift ;;
  esac
done

write_mode_0644() {
  local path="$1"
  cat > "$path"
  chmod 0644 "$path"
}

case "$command" in
  dsh-runtime-dir)
    user="${positional[0]:-}"
    [ -n "$user" ] || die "usage: host-units.sh dsh-runtime-dir <service-user>"
    uid="$(id -u "$user" 2>/dev/null)" || die "unknown service user: $user"
    install -d -m 0755 "$unit_dir/dsh.service.d"
    write_mode_0644 "$unit_dir/dsh.service.d/10-runtime-dir.conf" <<EOF
# Written by dsh-tg-docker-setup. dsh.service sets XDG_RUNTIME_DIR and lists
# /run/user/$uid in ReadWritePaths; without this ordering a boot can reach the
# unit before the lingering user manager has created that directory.
[Unit]
Requires=user-runtime-dir@$uid.service
Wants=user@$uid.service
After=user-runtime-dir@$uid.service user@$uid.service
EOF
    ;;
  dsh-runtime-dir-remove)
    rm -f "$unit_dir/dsh.service.d/10-runtime-dir.conf"
    rmdir "$unit_dir/dsh.service.d" 2>/dev/null || true
    ;;
  needrestart-dsh)
    install -d -m 0755 "$conf_dir"
    write_mode_0644 "$conf_dir/10-dsh.conf" <<'EOF'
# Written by dsh-tg-docker-setup. The updater is the only component that
# restarts the runtime; needrestart must not bounce these units on library
# upgrades, and the Penpot boot unit is a stack control command, not a daemon.
$nrconf{override_rc}{qr(^(dsh|dsh-updater|penpot)\.service$)} = 0;
EOF
    ;;
  needrestart-remove)
    rm -f "$conf_dir/10-dsh.conf"
    ;;
  penpot-unit)
    compose_dir="${positional[0]:-}"
    [ -n "$compose_dir" ] || die "usage: host-units.sh penpot-unit <compose-dir>"
    [ -d "$compose_dir" ] || die "no such directory: $compose_dir"
    compose_dir="$(cd "$compose_dir" && pwd -P)"
    [ -f "$compose_dir/compose.yaml" ] || die "no compose.yaml in $compose_dir"
    podman_compose="$(command -v podman-compose 2>/dev/null || true)"
    [ -n "$podman_compose" ] || die "podman-compose is not installed"
    case "$podman_compose" in
      /*) ;;
      *) podman_compose="$(cd "$(dirname "$podman_compose")" && pwd -P)/$(basename "$podman_compose")" ;;
    esac
    [ -x "$podman_compose" ] || die "podman-compose is not executable: $podman_compose"
    install -d -m 0755 "$unit_dir"
    write_mode_0644 "$unit_dir/penpot.service" <<EOF
# Written by dsh-tg-docker-setup. The CLI and DSH stay alive when this stack is
# stopped; the unit only brings the rootful Podman stack back at boot.
[Unit]
Description=Penpot design stack (Podman Compose)
After=network-online.target
Wants=network-online.target
RequiresMountsFor=$compose_dir
ConditionPathExists=$compose_dir/compose.yaml

[Service]
Type=oneshot
RemainAfterExit=yes
Environment=HOME=/root
Environment=PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
WorkingDirectory=$compose_dir
ExecStart=$podman_compose -f compose.yaml up -d
ExecStop=-$podman_compose -f compose.yaml stop
TimeoutStartSec=300
TimeoutStopSec=120

[Install]
WantedBy=multi-user.target
EOF
    ;;
  penpot-remove)
    rm -f "$unit_dir/penpot.service"
    ;;
  -h|--help)
    usage
    ;;
  *)
    die "unknown command: $command"
    ;;
esac
