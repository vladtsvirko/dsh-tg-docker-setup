/**
 * Tests for the setup-owned boot fragments written by scripts/host-units.sh.
 *
 * The files are what restart DSH after a reboot and bring the optional Penpot
 * stack back without a manual start. They are exercised on a real host by the
 * VM test; here the templates and their removal are pinned.
 *
 *   node --test host-units.test.mjs
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir, userInfo } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const here = dirname(fileURLToPath(import.meta.url))
const exec = promisify(execFile)
const helper = join(here, 'scripts', 'host-units.sh')

async function canExec(dir) {
  const probe = join(dir, '.probe')
  try {
    await writeFile(probe, '#!/bin/sh\nexit 0\n', { mode: 0o755 })
    await exec(probe)
    return true
  } catch {
    return false
  }
}

test('the helper is executable so repair and setup can run it by path', async () => {
  assert.notEqual((await stat(helper)).mode & 0o111, 0)
})

test('the dsh drop-in orders the unit after the lingering user runtime', async () => {
  const root = await mkdtemp(join(tmpdir(), 'host-units-dsh-'))
  if (!(await canExec(root))) {
    await rm(root, { recursive: true, force: true })
    return
  }
  try {
    const user = userInfo().username
    const uid = String(process.getuid())
    await exec('bash', [helper, 'dsh-runtime-dir', user, '--unit-dir', root])
    const dropin = join(root, 'dsh.service.d', '10-runtime-dir.conf')
    const text = await readFile(dropin, 'utf8')
    assert.match(text, new RegExp(`^Requires=user-runtime-dir@${uid}\\.service$`, 'm'))
    assert.match(text, new RegExp(`^Wants=user@${uid}\\.service$`, 'm'))
    assert.match(text, new RegExp(`^After=user-runtime-dir@${uid}\\.service user@${uid}\\.service$`, 'm'))

    await exec('bash', [helper, 'dsh-runtime-dir-remove', '--unit-dir', root])
    await assert.rejects(stat(dropin))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('the needrestart override excludes only the setup-owned units', async () => {
  const root = await mkdtemp(join(tmpdir(), 'host-units-needrestart-'))
  try {
    await exec('bash', [helper, 'needrestart-dsh', '--conf-dir', root])
    const file = join(root, '10-dsh.conf')
    const text = await readFile(file, 'utf8')
    assert.match(text, /override_rc/)
    assert.match(text, /\^\(dsh\|dsh-updater\|penpot\)/)
    assert.match(text, /service\$\)\} = 0;/)

    await exec('bash', [helper, 'needrestart-remove', '--conf-dir', root])
    await assert.rejects(stat(file))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('the Penpot unit starts the rootful compose stack at boot and can be removed', async () => {
  const root = await mkdtemp(join(tmpdir(), 'host-units-penpot-'))
  if (!(await canExec(root))) {
    await rm(root, { recursive: true, force: true })
    return
  }
  try {
    const composeDir = join(root, 'design')
    const unitDir = join(root, 'units')
    const bin = join(root, 'bin')
    const fakeCompose = join(bin, 'podman-compose')
    await mkdir(composeDir, { recursive: true })
    await mkdir(bin, { recursive: true })
    await writeFile(join(composeDir, 'compose.yaml'), 'services: {}\n')
    await writeFile(fakeCompose, '#!/bin/sh\nexit 0\n', { mode: 0o755 })

    await exec('bash', [helper, 'penpot-unit', composeDir, '--unit-dir', unitDir], {
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
    })
    const unit = join(unitDir, 'penpot.service')
    const text = await readFile(unit, 'utf8')
    const resolvedDir = await realpath(composeDir)
    assert.match(text, /^After=network-online\.target$/m)
    assert.match(text, /^Wants=network-online\.target$/m)
    assert.match(text, /^Type=oneshot$/m)
    assert.match(text, /^RemainAfterExit=yes$/m)
    assert.match(text, new RegExp(`^WorkingDirectory=${resolvedDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'))
    assert.ok(text.includes(`ExecStart=${fakeCompose} -f compose.yaml up -d`))
    assert.ok(text.includes(`ExecStop=-${fakeCompose} -f compose.yaml stop`))
    assert.match(text, /^WantedBy=multi-user\.target$/m)

    await exec('bash', [helper, 'penpot-remove', '--unit-dir', unitDir])
    await assert.rejects(stat(unit))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
