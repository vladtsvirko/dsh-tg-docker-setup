---
name: podman
description: Use this setup's rootless Podman for builds, compose stacks and test containers. Always tag built images and remove dangling multi-stage build images so they do not silently consume the disk.
---

# Podman

This host uses **rootless Podman** for the agent's containers. Docker is not
installed and there is no Docker socket. Read `docs/CONTAINERS.md` for the host
layout, networking and limits.

## Non-negotiables

- Run Podman as the service user. Do not use `sudo podman` for agent work.
- Use fully qualified image names (`docker.io/library/postgres:16-alpine`).
  Short names may prompt for a registry, which fails in a non-interactive shell.
- Always tag a build result:

  ```sh
  podman build -t "localhost/<project>:<tag>" -f Dockerfile .
  ```

  Use a stable repository and a version, date or short commit as the tag.
- A multi-stage build creates an internal **build-stage image** in addition to
  the tagged final image. That stage normally appears as `<none>:<none>`; it is
  not a missing tag. Remove it after a successful build:

  ```sh
  podman image prune -f
  ```

## Routine build pattern

```sh
set -euo pipefail

project="$(basename "$PWD")"
tag="localhost/${project}:$(git rev-parse --short HEAD 2>/dev/null || date +%Y%m%d-%H%M%S)"

podman build -t "$tag" -f Dockerfile .

# Dangling stage images are not used by the tagged result. Prune them only
# after the build, and not while another build is running.
podman image prune -f

podman images --filter "reference=localhost/${project}:*"
podman system df
```

Keep the tagged image you deploy. Remove old tags deliberately:

```sh
podman rmi "localhost/${project}:<old-tag>"
```

## What each cleanup does

| Command | Removes | Use |
|---|---|---|
| `podman image prune -f` | Dangling `<none>` images only | Routine cleanup after builds |
| `podman image prune -a -f` | All images not used by a container, including tagged ones | Only after reviewing every tag and running container |
| `podman system prune -f` | Stopped containers, unused networks, dangling images, build cache | Occasional host cleanup; broader than a build needs |

`--rm` and `--force-rm` on `podman build` remove intermediate **containers**;
they do not reliably remove the dangling build-stage **images**. Use
`podman image prune -f` for those.

Prune is global to the Podman store, not scoped to one project. Do not run it
concurrently with another build. If two builds must run in parallel, serialize
the build-and-prune steps with a lock rather than pruning underneath the other
build.

## Multi-stage builds

A Dockerfile like this is correct:

```dockerfile
FROM rust:1.100-slim AS build
...
RUN cargo build --release --locked

FROM debian:bookworm-slim
COPY --from=build /app/target/release/app /usr/local/bin/app
```

The compiler stage is large; the final image is small. Keep the multi-stage
layout and prune the old stage. Do not collapse it into one stage just to avoid
dangling images: that ships the compiler and its cache in the runtime image.

## Compose and Quadlet

- Give every built service a stable `image:` tag in `compose.yaml`, and keep
  `build:` only as the recipe.
- After `podman-compose build`, run `podman image prune -f` when no other build
  is active.
- Quadlet/systemd units should reference a tag, never an image ID that will be
  pruned.
- `podman-compose up` should not be the only place an image is named; the
  project should own the tag.

## Check before deleting

```sh
podman system df
podman images --filter dangling=true
podman ps -a
```

If `podman ps` fails on a container healthcheck record, fix or remove that
specific container state; do not use a broad prune as a workaround.

Never use `podman image prune -a` on a host with running services until you
have listed the tagged images and know which ones the units use.

## Build scripts

When adding a build script to a project, include the cleanup in the script
rather than relying on the next person to remember it:

```sh
podman build -t "$IMAGE" -f "$REPO/services/app/Dockerfile" "$REPO"
podman image prune -f
```

This is guidance for project scripts and agents. Do not wrap or replace
`/usr/bin/podman` globally: that breaks compose, Quadlet and concurrent builds.
