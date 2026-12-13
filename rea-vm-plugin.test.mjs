import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createController } from './components/dsh-rea-vm/lib/controller.js'

function fakeVm({ failUp = false } = {}) {
  const calls = []
  let exists = false
  const run = async (_command, args) => {
    calls.push(args)
    const action = args[0]
    if (action === 'status') {
      return {
        stdout: JSON.stringify({
          name: 'rea',
          state: exists ? 'running' : 'absent',
          port: exists ? 2222 : null,
          memory: '6G',
          cpus: '4',
          disk: '30G',
          base: 'rea-template',
          accel: 'kvm',
          created: 'now',
          runDir: '/tmp/rea',
          console: '/tmp/rea/console.log',
          template: '/tmp/rea-template.qcow2',
        }),
      }
    }
    if (action === 'up') {
      if (failUp) throw new Error('boot failed')
      exists = true
      return { stdout: '' }
    }
    if (action === 'destroy') {
      exists = false
      return { stdout: '' }
    }
    if (action === 'exec') return { stdout: 'rea 7.1.0\n' }
    if (action === 'push' || action === 'pull') return { stdout: '' }
    throw new Error(`unexpected ${action}`)
  }
  return { calls, run, isRunning: () => exists }
}

test('start clones a fresh VM and registers the REA MCP server', async () => {
  const vm = fakeVm()
  let registered
  let disposed = 0
  const controller = createController({
    config: { toolFamilies: 'artifact,android', name: 'rea', template: 'rea-template' },
    run: vm.run,
    registerServer: (name, entry) => {
      registered = { name, entry }
      return () => { disposed += 1 }
    },
  })

  const result = await controller.start()
  assert.equal(result.state, 'running')
  assert.equal(result.reaVersion, 'rea 7.1.0')
  assert.equal(registered.name, 'rea_vm')
  assert.equal(registered.entry.transport, 'stdio')
  assert.equal(registered.entry.command, '/usr/bin/ssh')
  assert.match(registered.entry.args.join(' '), /REA_MCP_TOOL_FAMILIES=artifact,android/)
  assert.ok(vm.calls.some((args) => args[0] === 'destroy'))
  assert.ok(vm.calls.some((args) => args[0] === 'up' && args.includes('--no-packages')))

  await controller.stop()
  assert.equal(disposed, 1)
  assert.equal(vm.isRunning(), false)
})

test('a failed start destroys the clone and does not register tools', async () => {
  const vm = fakeVm({ failUp: true })
  let registered = false
  const controller = createController({
    config: { name: 'rea' },
    run: vm.run,
    registerServer: () => { registered = true; return () => {} },
  })
  await assert.rejects(controller.start(), /start failed/)
  assert.equal(registered, false)
  assert.ok(vm.calls.some((args) => args[0] === 'destroy'))
})

test('toolFamilies must be a comma-separated list', () => {
  assert.throws(() => createController({
    config: { toolFamilies: 'artifact, android; rm -rf /' },
    registerServer: () => () => {},
  }), /toolFamilies/)
})

test('push refuses a path outside the session workspace', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'rea-vm-'))
  const workspace = path.join(root, 'workspace')
  await mkdir(workspace)
  await writeFile(path.join(root, 'outside.txt'), 'secret')
  const vm = fakeVm()
  const controller = createController({
    config: { name: 'rea' },
    run: vm.run,
    registerServer: () => () => {},
  })
  await controller.start()
  await assert.rejects(controller.push('../outside.txt', undefined, workspace), /inside the session workspace/)
  await assert.rejects(controller.pull('/etc/passwd', workspace), /work\/output/)
})

test('push copies a workspace path into /work/input', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'rea-vm-'))
  const workspace = path.join(root, 'workspace')
  await mkdir(workspace)
  await writeFile(path.join(workspace, 'sample.apk'), 'apk')
  const vm = fakeVm()
  const controller = createController({
    config: { name: 'rea' },
    run: vm.run,
    registerServer: () => () => {},
  })
  await controller.start()
  const result = await controller.push('sample.apk', undefined, workspace)
  assert.equal(result.remotePath, '/work/input/sample.apk')
  assert.ok(vm.calls.some((args) => args[0] === 'push' && args[3] === '/work/input/sample.apk'))
  await controller.stop()
})
