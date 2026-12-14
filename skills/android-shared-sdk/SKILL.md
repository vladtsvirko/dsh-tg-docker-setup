---
name: android-shared-sdk
description: Use the setup-wide Android SDK and emulator instead of creating a project-local SDK. Covers the shared /opt paths, project local.properties, shared AVDs, and how to request missing SDK components.
---

# Shared Android SDK

This setup owns one Android SDK:

```text
/opt/dsh-devtools/android-sdk
  build-tools, platforms, NDK, cmake, platform-tools
  emulator, system-images        (only if the emulator component is installed)
```

Every Android project uses it. A project must not keep its own copy of
build-tools, platforms, NDK or system images.

## Project settings

Point Gradle at the shared SDK:

```properties
# kasetka-android/local.properties — machine-specific, git-ignored
sdk.dir=/opt/dsh-devtools/android-sdk
```

Or leave `local.properties` absent and export:

```sh
export ANDROID_HOME=/opt/dsh-devtools/android-sdk
export ANDROID_SDK_ROOT=/opt/dsh-devtools/android-sdk
```

Do not commit `local.properties`; do not create
`<project>/.android-sdk`, `<project>/android-sdk`, or a second SDK under the
workspace.

## Build components

The shared setup SDK normally contains the build stack:

```text
platforms/android-36
build-tools/36.1.0
ndk/30.0.16248370
cmake/3.22.1
platform-tools
cmdline-tools
```

If a project needs another platform or build-tools version, add it to the
shared SDK as root:

```sh
sudo /opt/dsh-devtools/android-sdk/cmdline-tools/latest/bin/sdkmanager \
  --sdk_root=/opt/dsh-devtools/android-sdk "platforms;android-35"
```

Do not run `sdkmanager` into a project directory as the agent. The shared SDK
is root-owned; project-local SDKs are how duplicates reappear.

For a reusable setup change, extend `devtools.json`/`scripts/devtools.sh`
instead of installing ad hoc components only on this host.

## Emulator

The emulator is an optional setup component:

```sh
sudo ./setup.sh devtools install --tools android,emulator
```

It installs into the same `/opt/dsh-devtools/android-sdk`:

```text
emulator
platforms/android-34
system-images/android-34/google_apis/x86_64
```

It needs `/dev/kvm` and about 5.4 GB. It is not needed for Gradle, lint, JVM
tests or CI.

AVDs are user state and live outside the SDK:

```text
~/.android/avd/<name>.avd
~/.android/avd/<name>.ini
```

Use the shared emulator:

```sh
ANDROID_HOME=/opt/dsh-devtools/android-sdk \
ANDROID_SDK_ROOT=/opt/dsh-devtools/android-sdk \
/opt/dsh-devtools/android-sdk/emulator/emulator -avd <name> \
  -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect
```

The AVD config uses `image.sysdir.1=system-images/android-34/google_apis/x86_64/`;
that is relative to `ANDROID_HOME`, so the shared SDK resolves it.

`avdmanager`/`sdkmanager` wrappers in `/usr/local/bin` point at the shared
SDK. Use them, or the explicit
`/opt/dsh-devtools/android-sdk/cmdline-tools/latest/bin/` binaries.

## Duplicate check

Before creating anything under a project, check:

```sh
grep -R "sdk.dir" <project> --include=local.properties
echo "$ANDROID_HOME"
ls -d /opt/dsh-devtools/android-sdk
```

If a project has an `android-sdk`, `system-images`, `emulator` or `platforms`
directory, it is probably a duplicate. Verify what uses it before deleting.

## CI

CI runners (GitHub Actions `setup-android`/emulator-runner) create their own
SDK and AVD. Do not make CI depend on `/opt`, and do not copy the local SDK
into the repository.
