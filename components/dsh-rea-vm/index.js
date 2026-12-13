import z from '@deepseek-ai/schemastery'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { asJson, createController } from './lib/controller.js'

/** Host services required by the VM lifecycle tools. */
export const inject = ['tools', 'mcpManager']

export const name = 'rea-vm'

/** Configuration written by setup's managed `dsh-rea-vm` row. */
export const Config = z.object({
  vmScript: z.string().default('/usr/local/bin/dsh-rea-vm'),
  vmRoot: z.string().default('/srv/dsh/data/vm'),
  name: z.string().default('rea'),
  template: z.string().default('rea-template'),
  memory: z.string().default('6G'),
  cpus: z.number().step(1).min(1).max(16).default(4),
  disk: z.string().default('30G'),
  timeoutSeconds: z.number().step(1).min(30).max(1800).default(300),
  sshUser: z.string().default('dsh'),
  toolFamilies: z.string().default('artifact,android,apktool,flutter'),
  ghidra: z.boolean().default(false),
})

const stringOutput = {
  schema: { type: 'string' },
  render: (_args, value) => [{ type: 'text', text: value }],
}

export function apply(ctx, config = {}) {
  const cwd = () => process.cwd()
  const controller = createController({
    config,
    cwd,
    registerServer: (serverName, entry) => ctx.mcpManager.register(serverName, entry),
    logger: (line) => ctx.logger?.info?.(line),
  })

  ctx.effect(() => () => controller.dispose())

  ctx.tools.register(defineTool({
    name: 'rea_vm_start',
    description: 'Clone the prepared REA VM template, start the fresh VM, and expose the REA tools. This can take a minute and uses several GiB of RAM.',
    parameters: {},
    output: stringOutput,
    async execute() {
      const result = await controller.start()
      return asJson({ ok: true, ...result })
    },
  }))

  ctx.tools.register(defineTool({
    name: 'rea_vm_stop',
    description: 'Withdraw the REA tools and destroy the current clone. The prepared template is kept for the next start.',
    parameters: {},
    output: stringOutput,
    async execute() {
      const result = await controller.stop()
      return asJson({ ok: true, ...result })
    },
  }))

  ctx.tools.register(defineTool({
    name: 'rea_vm_status',
    description: 'Report whether the REA clone is running, its template, and its SSH endpoint.',
    parameters: {},
    output: stringOutput,
    async execute() {
      return asJson(await controller.status())
    },
  }))

  ctx.tools.register(defineTool({
    name: 'rea_vm_push',
    description: 'Copy a file or directory from the session workspace into the running REA VM at /work/input.',
    parameters: {
      localPath: { type: 'string', required: true, description: 'Path inside the session workspace.' },
      remoteName: { type: 'string', description: 'Optional single filename under /work/input; defaults to the local basename.' },
    },
    output: stringOutput,
    async execute(args, exec) {
      const cwd = exec.agent?.session?.header?.cwd
      return asJson({ ok: true, ...(await controller.push(args.localPath, args.remoteName, cwd)) })
    },
  }))

  ctx.tools.register(defineTool({
    name: 'rea_vm_pull',
    description: 'Copy an analysis result from /work/output in the running REA VM into the session workspace.',
    parameters: {
      remotePath: { type: 'string', required: true, description: 'Absolute path under /work/output in the VM.' },
    },
    output: stringOutput,
    async execute(args, exec) {
      const cwd = exec.agent?.session?.header?.cwd
      return asJson({ ok: true, ...(await controller.pull(args.remotePath, cwd)) })
    },
  }))
}
