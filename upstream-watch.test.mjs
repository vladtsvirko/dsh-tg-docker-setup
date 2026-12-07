import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import {
  compareVersions,
  diffTrees,
  englishBullets,
  lowestOfRange,
  normalizeManifest,
  parseNpmSpec,
  pickTarget,
  prepareVersion,
  renderChangelogEntry,
  renderReport,
  satisfies,
  scanImports,
  splitSetupVersion,
  summarizeDiff,
} from './scripts/upstream-watch.mjs'

test('setup versions split into DSH and product parts', () => {
  assert.deepEqual(splitSetupVersion('0.2.1-rc.5-0.18.1'), { dsh: '0.2.1-rc.5', product: '0.18.1' })
  assert.deepEqual(splitSetupVersion('0.2.2-rc.5-0.0.0'), { dsh: '0.2.2-rc.5', product: '0.0.0' })
  assert.throws(() => splitSetupVersion('0.2.1-rc.5'), /not <dsh>/)
})

test('prereleases order numerically, rc after beta', () => {
  assert.equal(compareVersions('0.2.2-rc.10', '0.2.2-rc.9'), 1)
  assert.equal(compareVersions('0.2.2-rc.5', '0.2.2-rc.5'), 0)
  assert.equal(compareVersions('0.2.2-rc.5', '0.2.2'), -1)
  assert.equal(compareVersions('0.2.2-alpha.9', '0.2.2-rc.1'), -1)
  assert.equal(compareVersions('0.2.10-rc.1', '0.2.9-rc.9'), 1)
})

test('pickTarget ignores alphas and older releases', () => {
  const versions = ['0.2.1-rc.5', '0.2.2-alpha.4', '0.2.2-rc.1', '0.2.2-rc.10', '0.3.0-alpha.1']
  assert.equal(pickTarget(versions, '0.2.1-rc.5'), '0.2.2-rc.10')
  assert.equal(pickTarget(versions, '0.2.2-rc.10'), undefined)
  assert.equal(pickTarget(['0.2.1-rc.5', '0.2.1-rc.6'], '0.2.1-rc.5'), '0.2.1-rc.6')
  assert.equal(pickTarget(['0.2.1-rc.5', '0.2.2'], '0.2.1-rc.5'), '0.2.2')
})

test('peer ranges admit what the loader admits', () => {
  const dsh = '>=0.1.0-rc.6 <0.3.0-0'
  assert.equal(satisfies('0.2.2-rc.5', dsh), true)
  assert.equal(satisfies('0.2.1-rc.5', dsh), true)
  assert.equal(satisfies('0.3.0-rc.1', dsh), false)
  assert.equal(satisfies('0.1.0-rc.5', dsh), false)
  assert.equal(satisfies('0.2.2-rc.5', '^4.0.1'), false)
  assert.equal(satisfies('4.1.0', '^4.0.1'), true)
  assert.equal(satisfies('5.0.0', '^4.0.1'), false)
  assert.equal(satisfies('0.2.3', '^0.2.1'), true)
  assert.equal(satisfies('0.3.0', '^0.2.1'), false)
  assert.equal(satisfies('4.2.0', '~4.1.0'), false)
  assert.equal(satisfies('4.1.9', '~4.1.0'), true)
  assert.equal(satisfies('4.9.0', '4.x'), true)
  assert.equal(satisfies('5.0.0', '4.x'), false)
  assert.equal(satisfies('0.2.2-rc.5', '0.2.1-rc.5 || 0.2.2-rc.5'), true)
  assert.equal(satisfies('0.2.2-rc.5', '0.2.0 - 0.2.2-rc.9'), true)
  assert.equal(lowestOfRange('^4.0.1'), '4.0.1')
  assert.equal(lowestOfRange('~4.1.0'), '4.1.0')
  assert.equal(lowestOfRange(''), undefined)
})

test('manifest comparison ignores the version field', () => {
  const before = normalizeManifest({ name: 'x', version: '1.0.0', bin: { x: 'a.js' }, dependencies: { a: '1' } })
  const after = normalizeManifest({ name: 'x', version: '2.0.0', bin: { x: 'a.js' }, dependencies: { a: '1' } })
  assert.deepEqual(before, after)
})

test('diffTrees reports added, removed and changed files', async () => {
  const work = await mkdtemp(join(tmpdir(), 'watch-test-'))
  try {
    const before = join(work, 'before')
    const after = join(work, 'after')
    await mkdir(before)
    await mkdir(after)
    await mkdir(join(before, 'lib'))
    await mkdir(join(after, 'lib'))
    await writeFile(join(before, 'lib', 'same.js'), 'same')
    await writeFile(join(after, 'lib', 'same.js'), 'same')
    await writeFile(join(before, 'lib', 'changed.js'), 'one')
    await writeFile(join(after, 'lib', 'changed.js'), 'two')
    await writeFile(join(before, 'lib', 'removed.js'), 'gone')
    await writeFile(join(after, 'lib', 'added.js'), 'new')
    await writeFile(join(before, 'package.json'), JSON.stringify({ name: 'x', version: '1.0.0' }))
    await writeFile(join(after, 'package.json'), JSON.stringify({ name: 'x', version: '2.0.0' }))

    const diff = await diffTrees(before, after)
    assert.deepEqual(diff.added, ['lib/added.js'])
    assert.deepEqual(diff.removed, ['lib/removed.js'])
    assert.deepEqual(diff.changed, ['lib/changed.js'])

    const summary = summarizeDiff(diff)
    assert.equal(summary.runtime, 3)
    assert.equal(summary.publicTypes, false)
  } finally {
    await rm(work, { recursive: true, force: true })
  }
})

test('scanImports finds the runtime packages a bundle loads', async () => {
  const work = await mkdtemp(join(tmpdir(), 'watch-test-'))
  try {
    await mkdir(join(work, 'lib'), { recursive: true })
    await writeFile(
      join(work, 'lib', 'index.js'),
      "import type { Agent } from '@deepseek-ai/dsh-agent'\nconst tools = require('@deepseek-ai/dsh-tools')\n",
    )
    const imports = await scanImports(work)
    assert.deepEqual([...imports.keys()].sort(), ['@deepseek-ai/dsh-agent', '@deepseek-ai/dsh-tools'])
  } finally {
    await rm(work, { recursive: true, force: true })
  }
})

test('release notes: the English block wins over the Chinese one', () => {
  const body = [
    '<h3 id="cn-0.2.2-rc.5">体验优化</h3>',
    '- 中文条目',
    '<h3 id="en-0.2.2-rc.5">Improvements</h3>',
    '- Server-side search, no per-search charge.',
    '- Another English bullet.',
    'Full Changelog: https://example.invalid',
  ].join('\n')
  assert.deepEqual(englishBullets(body), ['Server-side search, no per-search charge.', 'Another English bullet.'])
  assert.deepEqual(englishBullets(''), [])
})

test('npm specs round-trip scoped and unscoped names', () => {
  assert.deepEqual(parseNpmSpec('dsh-penpot-plugin@0.10.4'), { name: 'dsh-penpot-plugin', version: '0.10.4' })
  assert.deepEqual(parseNpmSpec('@scope/pkg@1.2.3-rc.1'), { name: '@scope/pkg', version: '1.2.3-rc.1' })
  assert.equal(parseNpmSpec('not-a-pin'), undefined)
})

test('prepareVersion moves the tag, the DSH part and inserts a changelog section', async () => {
  const work = await mkdtemp(join(tmpdir(), 'watch-test-'))
  const from = '0.2.1-rc.5-0.18.1'
  const to = '0.2.2-rc.5-0.0.0'
  try {
    await writeFile(join(work, 'VERSION'), `${from}\n`)
    await writeFile(join(work, 'AGENTS.md'), `setup VERSION:  ${from}        tag v${from}\n`)
    await writeFile(join(work, 'README.md'), `tag v${from}; tested \`0.2.1-rc.5\` needs no exemption\n`)
    await writeFile(join(work, 'CHANGELOG.md'), `# Changelog\n\n## ${from}\n\n### Fixed\n\n- old\n`)
    await mkdir(join(work, 'docs'))
    await writeFile(join(work, 'docs', 'VERSIONS.md'), `| setup | \`${from}\` |\nDSH part (\`0.2.1-rc.5\`)\n`)

    const context = {
      target: '0.2.2-rc.5',
      setupTo: to,
      releases: [{ bullets: ['Upstream bullet one.', 'Upstream bullet two.'] }],
    }
    const changed = await prepareVersion(work, from, to, context)
    assert.deepEqual(changed.sort(), ['AGENTS.md', 'CHANGELOG.md', 'README.md', 'VERSION', 'docs/VERSIONS.md'])

    assert.equal((await readFile(join(work, 'VERSION'), 'utf8')).trim(), to)
    assert.match(await readFile(join(work, 'AGENTS.md'), 'utf8'), new RegExp(`setup VERSION:  ${to}`))
    assert.match(await readFile(join(work, 'README.md'), 'utf8'), /0\.2\.2-rc\.5/)
    assert.doesNotMatch(await readFile(join(work, 'README.md'), 'utf8'), /0\.2\.1-rc\.5/)
    assert.match(await readFile(join(work, 'docs/VERSIONS.md'), 'utf8'), /0\.2\.2-rc\.5/)

    const changelog = await readFile(join(work, 'CHANGELOG.md'), 'utf8')
    assert.ok(changelog.startsWith('# Changelog\n\n## 0.2.2-rc.5-0.0.0\n'))
    assert.ok(changelog.includes(`## ${from}`))
    assert.ok(changelog.includes('Upstream bullet one.'))
  } finally {
    await rm(work, { recursive: true, force: true })
  }
})

test('renderChangelogEntry links the two reports', () => {
  const entry = renderChangelogEntry({
    target: '0.2.2-rc.5',
    setupTo: '0.2.2-rc.5-0.0.0',
    releases: [{ bullets: ['One.'] }],
  })
  assert.match(entry, /^## 0\.2\.2-rc\.5-0\.0\.0/)
  assert.match(entry, /TG-CONNECTOR-INCOMPATIBILITIES\.md/)
  assert.match(entry, /PENPOT-PLUGIN-INCOMPATIBILITIES\.md/)
})

test('renderReport names the verdict and every checked plugin version', () => {
  const context = {
    generatedAt: '2026-12-07T20:00:00Z',
    pinned: '0.2.1-rc.5',
    target: '0.2.2-rc.5',
    setupFrom: '0.2.1-rc.5-0.18.1',
    setupTo: '0.2.2-rc.5-0.0.0',
    releases: [],
    guides: [],
    setup: {
      verdict: 'review',
      checks: [{ name: 'dsh bin', status: 'pass', detail: 'lib/bin.js' }],
    },
    plugins: {},
  }
  const plugin = {
    label: 'Telegram connector',
    verdict: 'review',
    breaks: [],
    notes: ['`@deepseek-ai/dsh-agent` changed (4 runtime files, public types changed)'],
    variants: [
      {
        role: 'catalog',
        version: '0.19.2',
        peers: [{ name: '@deepseek-ai/dsh-agent', range: '>=0.1.0-rc.6 <0.3.0-0', version: '0.2.2-rc.5', ok: true, note: '' }],
        client: { export: './lib/client.js', glue: { configRow: true, loader: true }, present: true },
        bundlePatch: true,
        contract: [
          {
            name: '@deepseek-ai/dsh-agent',
            summary: { added: 1, removed: 0, changed: 1, runtime: 1, publicTypes: true, sample: ['lib/index.js'] },
          },
        ],
        importsChanged: [{}],
      },
    ],
  }
  const report = renderReport(context, plugin)
  assert.match(report, /Verdict: needs review/)
  assert.match(report, /checked: \*\*0\.19\.2\*\* \(catalog\)/)
  assert.match(report, /plugins\.row\.config/)
  assert.match(report, /dsh bin/)
})
