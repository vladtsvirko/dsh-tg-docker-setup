import { execFile } from 'node:child_process'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const REA = '/usr/local/bin/rea'
const JADX_JAR = '/opt/rea/providers/jadx-headless-mcp-0.8.0-all.jar'
const FAMILIES = /^[a-z0-9-]+(?:,[a-z0-9-]+)*$/

function asJson(value) {
  return JSON.stringify(value)
}

function inside(parent, child) {
  const rel = path.relative(parent, child)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

/**
 * The VM lifecycle is deliberately small and shell-driven: the setup ships
 * `dsh-rea-vm` (a clone of the instance's dsh-vm instrument), and this class
 * only composes it with the DSH MCP manager. Keeping the controller independent
 * of Cordis makes the start/stop ordering testable without a live DSH host.
 */
export function createController(options) {
  const config = options.config ?? {}
  const run = options.run ?? runCommand
  const registerServer = options.registerServer
  const logger = options.logger ?? (() => {})
  const vmRoot = config.vmRoot ?? '/srv/dsh/data/vm'
  const vmScript = config.vmScript ?? '/usr/local/bin/dsh-rea-vm'
  const name = config.name ?? 'rea'
  const template = config.template ?? 'rea-template'
  const memory = config.memory ?? '6G'
  const cpus = config.cpus ?? 4
  const disk = config.disk ?? '30G'
  const timeoutSeconds = config.timeoutSeconds ?? 300
  const sshUser = config.sshUser ?? 'dsh'
  const sshKey = config.sshKey ?? path.join(vmRoot, 'keys', 'id_ed25519')
  const toolFamilies = config.toolFamilies ?? 'artifact,android,apktool,flutter'
  const ghidra = config.ghidra === true
  let registration
  let disposed = false

  if (!FAMILIES.test(toolFamilies)) {
    throw new Error('rea-vm: toolFamilies must be a comma-separated list of tool family ids')
  }

  const baseArgs = (action, args = []) => [action, name, ...args]

  async function call(args, timeoutMs = 60_000) {
    return run(vmScript, args, {
      timeoutMs,
      maxBuffer: 4 * 1024 * 1024,
      env: { ...process.env, DSH_VM_ROOT: vmRoot },
    })
  }

  async function status() {
    try {
      const result = await call(['status', name, '--json'], 20_000)
      const parsed = JSON.parse(result.stdout)
      return { ...parsed, running: parsed.state === 'running' }
    } catch {
      return {
        name,
        state: 'absent',
        running: false,
        template,
        runDir: path.join(vmRoot, 'runs', name),
      }
    }
  }

  function disposeRegistration() {
    if (registration === undefined) return
    const remove = registration
    registration = undefined
    try {
      remove()
    } catch (error) {
      logger(`rea-vm: could not withdraw the REA MCP server: ${String(error)}`)
    }
  }

  async function stop() {
    disposeRegistration()
    try {
      await call(['destroy', name, '--yes'], 60_000)
    } catch (error) {
      logger(`rea-vm: destroy reported: ${String(error)}`)
    }
    return status()
  }

  function mcpEntry(port) {
    const env = [
      `REA_MCP_TOOL_FAMILIES=${toolFamilies}`,
      `REA_JADX_MCP_JAR=${JADX_JAR}`,
      ...(ghidra
        ? ['GHIDRA_INSTALL_DIR=/opt/ghidra', 'JAVA_HOME=/opt/jdk-25']
        : []),
    ]
    const remote = `env ${env.join(' ')} ${REA} mcp`
    return {
      transport: 'stdio',
      command: '/usr/bin/ssh',
      args: [
        '-T',
        '-i', sshKey,
        '-p', String(port),
        '-o', 'StrictHostKeyChecking=no',
        '-o', 'UserKnownHostsFile=/dev/null',
        '-o', 'LogLevel=ERROR',
        `${sshUser}@127.0.0.1`,
        remote,
      ],
      toolCallTimeoutMs: 450_000,
    }
  }

  async function start() {
    if (disposed) throw new Error('rea-vm: the controller is disposed')
    if (registration !== undefined) {
      const current = await status()
      if (current.running) return { ...current, toolFamilies, alreadyStarted: true }
      disposeRegistration()
    }

    // A clone is intentionally single-use. Even a stopped run is discarded so
    // a start can never inherit a previous target's state.
    try {
      await call(['destroy', name, '--yes'], 60_000)
    } catch {
      // Absent is the normal first-start case.
    }

    try {
      await call([
        'up', name,
        '--base', template,
        '--memory', memory,
        '--cpus', String(cpus),
        '--disk', disk,
        '--no-packages',
        '--wait',
        '--timeout', String(timeoutSeconds),
      ], (timeoutSeconds + 120) * 1000)
      const state = await status()
      if (!state.running || !state.port) {
        throw new Error(`VM ${name} did not report a running SSH endpoint`)
      }

      const health = await call(['exec', name, '--', REA, '--version'], 30_000)
      if (!health.stdout.trim()) throw new Error('REA did not answer inside the VM')

      if (registerServer === undefined) throw new Error('REA MCP manager is unavailable')
      registration = registerServer('rea_vm', mcpEntry(state.port))
      logger(`rea-vm: ${name} started on port ${state.port}`)
      return {
        ...state,
        toolFamilies,
        ghidra,
        reaVersion: health.stdout.trim(),
      }
    } catch (error) {
      await stop()
      throw new Error(`rea-vm: start failed: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  async function push(localPath, remoteName, sessionCwd) {
    const cwd = sessionCwd ?? options.cwd?.() ?? process.cwd()
    const absolute = path.resolve(cwd, localPath)
    const real = await fs.realpath(absolute)
    if (!inside(await fs.realpath(cwd), real)) {
      throw new Error('rea-vm: only files inside the session workspace can be pushed')
    }
    const stat = await fs.stat(real)
    if (!stat.isFile() && !stat.isDirectory()) throw new Error('rea-vm: the path is not a regular file or directory')
    const leaf = remoteName ?? path.basename(real)
    if (leaf.includes('/') || leaf === '.' || leaf === '..') {
      throw new Error('rea-vm: remoteName must be a single path segment')
    }
    const remote = `/work/input/${leaf}`
    await call(['push', name, real, remote], 120_000)
    return { localPath: real, remotePath: remote }
  }

  async function pull(remotePath, sessionCwd) {
    if (!remotePath.startsWith('/work/output/') || remotePath.includes('\0')) {
      throw new Error('rea-vm: remotePath must be under /work/output/')
    }
    const cwd = sessionCwd ?? options.cwd?.() ?? process.cwd()
    const output = path.join(cwd, 'rea-vm-output')
    await fs.mkdir(output, { recursive: true })
    const local = path.join(output, path.basename(remotePath))
    await call(['pull', name, remotePath, local], 120_000)
    return { remotePath, localPath: local }
  }

  async function dispose() {
    if (disposed) return
    disposed = true
    disposeRegistration()
  }

  return { start, stop, status, push, pull, dispose }
}

async function runCommand(command, args, options = {}) {
  try {
    const result = await execFileAsync(command, args, {
      timeout: options.timeoutMs,
      maxBuffer: options.maxBuffer,
      env: options.env ?? process.env,
    })
    return { stdout: result.stdout, stderr: result.stderr }
  } catch (error) {
    const stderr = typeof error.stderr === 'string' ? error.stderr.trim() : ''
    const stdout = typeof error.stdout === 'string' ? error.stdout.trim() : ''
    const detail = stderr || stdout || error.message
    throw new Error(`${command} ${args[0] ?? ''}: ${detail}`)
  }
}

export { asJson }
