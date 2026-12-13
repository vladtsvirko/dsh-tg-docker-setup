#!/usr/bin/env bash
# Provision the REA template inside a disposable Debian 13 guest.
#
# This script runs as root in the guest, driven by scripts/rea-vm-prepare.sh.
# It must leave no credentials and no first-boot identity in the template; the
# caller flattens the disk and boots only clones afterwards.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
exec > >(tee /var/log/rea-vm-provision.log) 2>&1

PROFILE="${REA_VM_PROFILE:-standard}"
REA_VERSION="${REA_VERSION:-7.1.0}"
JADX_VERSION="${REA_JADX_VERSION:-0.8.0}"
JADX_SHA256="${REA_JADX_SHA256:-4b9a01c23845c123c217840182d2b5f2c26a7ca20dec3d08810b310fc80a2372}"
NODE_VERSION="${REA_NODE_VERSION:-22.23.4}"

log() { printf '==> %s\n' "$*"; }
warn() { printf '[!] %s\n' "$*" >&2; }

apt-get update -qq
apt-get install -y -qq --no-install-recommends \
  ca-certificates curl git xz-utils unzip jq openssh-server \
  openjdk-21-jdk-headless

log "installing Node $NODE_VERSION"
node_base="https://nodejs.org/dist/v${NODE_VERSION}"
node_tar="node-v${NODE_VERSION}-linux-x64.tar.xz"
curl -fsSL --retry 3 -o "/tmp/${node_tar}" "${node_base}/${node_tar}"
curl -fsSL --retry 3 -o /tmp/SHASUMS256.txt "${node_base}/SHASUMS256.txt"
grep " ${node_tar}\$" /tmp/SHASUMS256.txt | (cd /tmp && sha256sum -c -)
mkdir -p /usr/local/lib/nodejs
tar -xJf "/tmp/${node_tar}" -C /usr/local/lib/nodejs
ln -sfn "/usr/local/lib/nodejs/node-v${NODE_VERSION}-linux-x64" /opt/node
ln -sfn /opt/node/bin/node /usr/local/bin/node
ln -sfn /opt/node/bin/npm /usr/local/bin/npm
ln -sfn /opt/node/bin/npx /usr/local/bin/npx

log "installing rea-agents@$REA_VERSION"
mkdir -p /opt/rea
cd /opt/rea
npm init -y >/dev/null
npm install --omit=dev --no-audit --no-fund "rea-agents@${REA_VERSION}"
cat >/usr/local/bin/rea <<'EOF'
#!/bin/sh
exec /usr/local/bin/node /opt/rea/node_modules/rea-agents/scripts/rea.mjs "$@"
EOF
chmod 0755 /usr/local/bin/rea

log "installing JADX headless MCP $JADX_VERSION"
mkdir -p /opt/rea/providers
jar="/opt/rea/providers/jadx-headless-mcp-${JADX_VERSION}-all.jar"
curl -fsSL --retry 3 -o "$jar" \
  "https://github.com/1013503897/jadx-headless-mcp/releases/download/v${JADX_VERSION}/jadx-headless-mcp-${JADX_VERSION}-all.jar"
printf '%s  %s\n' "$JADX_SHA256" "$jar" | sha256sum -c -

if apt-cache show apktool >/dev/null 2>&1; then
  log "installing apktool"
  apt-get install -y -qq --no-install-recommends apktool
else
  warn "apktool is unavailable in this image; APK resource decoding will be limited"
fi

log "installing Chromium for browser observation"
apt-get install -y -qq --no-install-recommends chromium || warn "Chromium package is unavailable"

if [ "$PROFILE" = full ]; then
  log "installing Temurin JDK 25 for Ghidra"
  curl -fsSL --retry 3 -o /tmp/jdk25.tar.gz \
    'https://api.adoptium.net/v3/binary/latest/25/ga/linux/x64/jdk/hotspot/normal/eclipse'
  mkdir -p /opt/jdk-25
  tar -xzf /tmp/jdk25.tar.gz -C /opt/jdk-25 --strip-components=1
  /opt/jdk-25/bin/java -version

  log "installing Ghidra 12.2"
  curl -fsSL --retry 3 -o /tmp/ghidra.zip \
    'https://github.com/NationalSecurityAgency/ghidra/releases/download/Ghidra_12.2_build/ghidra_12.2_PUBLIC_20261016.zip'
  unzip -q /tmp/ghidra.zip -d /opt
  ghidra_dir="$(find /opt -maxdepth 1 -type d -name 'ghidra_12.2_PUBLIC*' | head -1)"
  [ -n "$ghidra_dir" ] || { echo "Ghidra extraction failed" >&2; exit 1; }
  ln -sfn "$ghidra_dir" /opt/ghidra
  rm -f /tmp/ghidra.zip
else
  log "standard profile: skipping Ghidra"
fi

cat >/etc/rea-vm.json <<EOF
{"rea_version":"${REA_VERSION}","jadx_version":"${JADX_VERSION}","profile":"${PROFILE}","node_version":"${NODE_VERSION}"}
EOF

cat >/etc/profile.d/rea.sh <<'EOF'
export REA_JADX_MCP_JAR=/opt/rea/providers/jadx-headless-mcp-0.8.0-all.jar
export PATH=/usr/local/bin:$PATH
EOF
chmod 0644 /etc/profile.d/rea.sh

log "verifying REA"
REA_JADX_MCP_JAR="$jar" /usr/local/bin/rea inspect-apk-signature --help >/dev/null 2>&1 || true
/usr/local/bin/rea --version

log "cleaning first-boot identity"
apt-get clean
rm -rf /var/lib/apt/lists/* /tmp/* /var/tmp/* /root/.npm /home/dsh/.npm 2>/dev/null || true
rm -f /root/.bash_history /home/dsh/.bash_history 2>/dev/null || true
cloud-init clean --logs --seed 2>/dev/null || true
rm -f /etc/ssh/ssh_host_* 2>/dev/null || true
truncate -s 0 /etc/machine-id 2>/dev/null || true
sync

mkdir -p /var/lib/rea-vm
cp /etc/rea-vm.json /var/lib/rea-vm/ready
log "template ready: $(cat /etc/rea-vm.json)"
