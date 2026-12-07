#!/usr/bin/env node
/**
 * Nightly upstream watch.
 *
 * Answers one question on a schedule: is there a newer DSH release candidate
 * than the one this setup pins, and what would it cost to adopt it?
 *
 * The output is deliberately split:
 *
 *   docs/TG-CONNECTOR-INCOMPATIBILITIES.md   connector findings
 *   docs/PENPOT-PLUGIN-INCOMPATIBILITIES.md  Penpot plugin findings
 *   VERSION + the docs that name it          the prepared setup release
 *
 * `--check` only reports; `--prepare` also writes the reports and the version
 * bump.  Nothing here tags, publishes or installs anything: a human merges the
 * prepared branch and runs the release checklist.
 *
 * Checks are static by default (published tarballs, manifests, upstream docs).
 * `--deep` additionally boots the target CLI in a throwaway DSH_HOME to prove
 * the two commands the setup depends on still answer.
 *
 * Usage:
 *   node scripts/upstream-watch.mjs [--check | --prepare] [--target <version>]
 *        [--deep] [--allow-dirty] [--result <json>]
 *        [--out-dir <dir>] [--keep]
 */
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const exec = promisify(execFile)
const here = dirname(fileURLToPath(import.meta.url))
export const repoRoot = resolve(here, '..')

const REGISTRY = (process.env.DSH_NPM_REGISTRY ?? 'https://registry.npmjs.org').replace(/\/+$/, '')
const GITHUB_API = 'https://api.github.com'
const UPSTREAM_REPO = 'deepseek-ai/deepseek-harness'
const UPSTREAM_TAG_PREFIX = 'dsh-v'
const USER_AGENT = 'dsh-setup-upstream-watch'

/**
 * Packages whose published shape the setup, the connector or the Penpot plugin
 * bind to.  Diffing byte-for-byte beats reading source: a version bump with an
 * unchanged contract is not a finding.
 */
export const CONTRACT_PACKAGES = [
  '@deepseek-ai/dsh',
  '@deepseek-ai/dsh-agent',
  '@deepseek-ai/dsh-llm',
  '@deepseek-ai/dsh-session',
  '@deepseek-ai/dsh-tools',
  '@deepseek-ai/dsh-plugin-manager',
  '@deepseek-ai/dsh-app-boot',
  '@deepseek-ai/dsh-base',
  '@deepseek-ai/dsh-client-ui-cordis',
  '@deepseek-ai/dsh-client-ui-plugin-manager',
]

const MANIFEST_KEYS = [
  'name',
  'type',
  'main',
  'module',
  'bin',
  'exports',
  'engines',
  'dependencies',
  'peerDependencies',
  'optionalDependencies',
  'dsh',
  'files',
]

const REPORT_FILES = {
  'dsh-telegram-connector': 'docs/TG-CONNECTOR-INCOMPATIBILITIES.md',
  'dsh-penpot-plugin': 'docs/PENPOT-PLUGIN-INCOMPATIBILITIES.md',
}

const PLUGIN_LABELS = {
  'dsh-telegram-connector': 'Telegram connector',
  'dsh-penpot-plugin': 'Penpot plugin',
}

// ---------------------------------------------------------------------------
// semver (only the forms these manifests use; prereleases compare literally)
// ---------------------------------------------------------------------------

export function parseVersion(value) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(
    String(value).trim(),
  )
  if (match === null) return undefined
  return {
    nums: [match[1], match[2], match[3]].map(Number),
    pre: match[4] === undefined ? [] : match[4].split('.'),
  }
}

export function compareVersions(left, right) {
  const one = parseVersion(left)
  const two = parseVersion(right)
  if (one === undefined || two === undefined) {
    throw new Error(`cannot compare ${JSON.stringify(left)} and ${JSON.stringify(right)}`)
  }
  for (let index = 0; index < 3; index += 1) {
    if (one.nums[index] !== two.nums[index]) return one.nums[index] < two.nums[index] ? -1 : 1
  }
  if (one.pre.length === 0 && two.pre.length === 0) return 0
  if (one.pre.length === 0) return 1
  if (two.pre.length === 0) return -1
  const length = Math.max(one.pre.length, two.pre.length)
  for (let index = 0; index < length; index += 1) {
    const a = one.pre[index]
    const b = two.pre[index]
    if (a === undefined) return -1
    if (b === undefined) return 1
    const aNumber = /^\d+$/.test(a)
    const bNumber = /^\d+$/.test(b)
    if (aNumber && bNumber) {
      if (Number(a) !== Number(b)) return Number(a) < Number(b) ? -1 : 1
      continue
    }
    if (aNumber) return -1
    if (bNumber) return 1
    if (a !== b) return a < b ? -1 : 1
  }
  return 0
}

function parsePartial(value) {
  const match = /^v?(\d+|[xX*])(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(?:-([0-9A-Za-z.-]+))?$/.exec(
    String(value).trim(),
  )
  if (match === null) return undefined
  const parts = [match[1], match[2], match[3]]
  const nums = []
  let wildcard = 3
  for (let index = 0; index < 3; index += 1) {
    const part = parts[index]
    if (part === undefined || /^[xX*]$/.test(part)) {
      if (wildcard === 3) wildcard = index
      nums.push(0)
    } else {
      nums.push(Number(part))
    }
  }
  return { nums, wildcard, pre: match[4] === undefined ? [] : match[4].split('.') }
}

function versionFromPartial(partial) {
  return `${partial.nums.join('.')}${partial.pre.length === 0 ? '' : `-${partial.pre.join('.')}`}`
}

function compareToPartial(version, partial) {
  const parsed = parseVersion(version)
  for (let index = 0; index < 3; index += 1) {
    if (parsed.nums[index] !== partial.nums[index]) return parsed.nums[index] < partial.nums[index] ? -1 : 1
  }
  if (partial.pre.length === 0) return parsed.pre.length === 0 ? 0 : -1
  if (parsed.pre.length === 0) return 1
  const length = Math.max(parsed.pre.length, partial.pre.length)
  for (let index = 0; index < length; index += 1) {
    const a = parsed.pre[index]
    const b = partial.pre[index]
    if (a === undefined) return -1
    if (b === undefined) return 1
    const aNumber = /^\d+$/.test(a)
    const bNumber = /^\d+$/.test(b)
    if (aNumber && bNumber) {
      if (Number(a) !== Number(b)) return Number(a) < Number(b) ? -1 : 1
      continue
    }
    if (aNumber) return -1
    if (bNumber) return 1
    if (a !== b) return a < b ? -1 : 1
  }
  return 0
}

function bump(partial, index) {
  const nums = [...partial.nums]
  nums[index] += 1
  for (let rest = index + 1; rest < 3; rest += 1) nums[rest] = 0
  return nums
}

function satisfiesComparator(version, comparator) {
  const match = /^(\^|~|>=|<=|>|<|=)?\s*(.+)$/.exec(comparator)
  if (match === null) return false
  const operator = match[1] ?? '='
  const partial = parsePartial(match[2])
  if (partial === undefined) return false
  const comparison = compareToPartial(version, partial)

  if (operator === '=') {
    if (partial.wildcard < 3) {
      const parsed = parseVersion(version)
      for (let index = 0; index < partial.wildcard; index += 1) {
        if (parsed.nums[index] !== partial.nums[index]) return false
      }
      return true
    }
    return comparison === 0
  }
  if (operator === '>=') return comparison >= 0
  if (operator === '>') return comparison > 0
  if (operator === '<=') return comparison <= 0
  if (operator === '<') return comparison < 0
  if (operator === '^') {
    const upper = partial.nums[0] === 0
      ? partial.nums[1] === 0
        ? [...partial.nums.slice(0, 2), partial.nums[2] + 1]
        : bump(partial, 1)
      : bump(partial, 0)
    return comparison >= 0 && compareVersions(version, `${upper.join('.')}-0`) < 0
  }
  if (operator === '~') {
    const upper = bump(partial, 1)
    return comparison >= 0 && compareVersions(version, `${upper.join('.')}-0`) < 0
  }
  return false
}

/**
 * Prereleases are admitted the way the runtime loader does it
 * (`includePrerelease: true`): a comparator is a plain ordering check, not the
 * "same tuple" rule stock node-semver applies to prereleases.
 */
export function satisfies(version, range) {
  const parsed = parseVersion(version)
  if (parsed === undefined) return false
  return String(range)
    .split('||')
    .some((part) => {
      const trimmed = part.trim()
      if (trimmed === '' || trimmed === '*') return true
      const hyphen = /^(\S+)\s+-\s+(\S+)$/.exec(trimmed)
      if (hyphen !== null) {
        const low = parsePartial(hyphen[1])
        const high = parsePartial(hyphen[2])
        if (low === undefined || high === undefined) return false
        return compareToPartial(version, low) >= 0 && compareToPartial(version, high) <= 0
      }
      return trimmed.split(/\s+/).filter(Boolean).every((comparator) => satisfiesComparator(version, comparator))
    })
}

/** The lowest version a declared dependency range admits; used for cordis. */
export function lowestOfRange(range) {
  const match = /(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/.exec(String(range ?? ''))
  return match === null ? undefined : match[1]
}

export function splitSetupVersion(version) {
  const match = /^(.+)-(\d+)\.(\d+)\.(\d+)$/.exec(String(version).trim())
  if (match === null) throw new Error(`VERSION ${JSON.stringify(version)} is not <dsh>-<major>.<minor>.<patch>`)
  return { dsh: match[1], product: `${match[2]}.${match[3]}.${match[4]}` }
}

export function isReleaseTarget(version) {
  return /^\d+\.\d+\.\d+(?:-rc\.\d+)?$/.test(String(version))
}

/** Newest stable or `-rc.` release; alphas are context, never targets. */
export function pickTarget(versions, pinned) {
  const eligible = versions.filter(isReleaseTarget)
  let newest
  for (const version of eligible) {
    if (newest === undefined || compareVersions(version, newest) > 0) newest = version
  }
  if (newest === undefined || compareVersions(newest, pinned) <= 0) return undefined
  return newest
}

// ---------------------------------------------------------------------------
// files, tarballs and manifests
// ---------------------------------------------------------------------------

function stable(value) {
  if (Array.isArray(value)) return value.map(stable)
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stable(value[key])]))
  }
  return value
}

export function normalizeManifest(manifest) {
  const projected = {}
  for (const key of MANIFEST_KEYS) {
    if (manifest?.[key] !== undefined) projected[key] = manifest[key]
  }
  return stable(projected)
}

export function manifestChanges(before, after) {
  const one = normalizeManifest(before ?? {})
  const two = normalizeManifest(after ?? {})
  const changes = []
  for (const key of MANIFEST_KEYS) {
    const left = JSON.stringify(one[key] ?? null)
    const right = JSON.stringify(two[key] ?? null)
    if (left !== right) changes.push({ key, before: one[key], after: two[key] })
  }
  return changes
}

async function listFiles(root, base = root) {
  const entries = (await readdir(root, { withFileTypes: true })).sort((left, right) =>
    left.name.localeCompare(right.name),
  )
  const files = []
  for (const entry of entries) {
    const path = join(root, entry.name)
    if (entry.isDirectory()) files.push(...(await listFiles(path, base)))
    else if (entry.isFile()) files.push(relative(base, path))
  }
  return files
}

async function hashTree(root) {
  const hashes = new Map()
  for (const file of await listFiles(root)) {
    const path = join(root, file)
    const body = await readFile(path)
    let digestBody = body
    if (file === 'package.json') {
      try {
        digestBody = Buffer.from(JSON.stringify(normalizeManifest(JSON.parse(body.toString('utf8')))))
      } catch {
        // A broken package.json is itself a finding; hash the bytes.
      }
    }
    hashes.set(file.split(sep).join('/'), createHash('sha256').update(digestBody).digest('hex'))
  }
  return hashes
}

export async function diffTrees(beforeDir, afterDir) {
  const before = await hashTree(beforeDir)
  const after = await hashTree(afterDir)
  const added = [...after.keys()].filter((file) => !before.has(file))
  const removed = [...before.keys()].filter((file) => !after.has(file))
  const changed = [...before.keys()].filter((file) => after.has(file) && before.get(file) !== after.get(file))
  return { added, removed, changed }
}

const isTypeFile = (file) => file.endsWith('.d.ts') || file.endsWith('.d.ts.map')
const isMapFile = (file) => file.endsWith('.map')

const isRuntimeFile = (file) =>
  file.startsWith('lib/') &&
  /\.(?:js|cjs|mjs|json)$/.test(file) &&
  !isTypeFile(file) &&
  !isMapFile(file) &&
  file !== 'package.json'

export function summarizeDiff(diff) {
  const all = [...diff.added, ...diff.removed, ...diff.changed]
  const runtime = all.filter(isRuntimeFile)
  return {
    added: diff.added.length,
    removed: diff.removed.length,
    changed: diff.changed.length,
    runtime: runtime.length,
    source: all.filter((file) => file.startsWith('src/')).length,
    docs: all.filter((file) => file.startsWith('docs/')).length,
    publicTypes: all.some(isTypeFile),
    sample: runtime.slice(0, 8),
  }
}

export function parseNpmSpec(spec) {
  const match = /^((?:@[^/]+\/)?[^@]+)@([0-9][^@]*)$/.exec(String(spec ?? ''))
  return match === null ? undefined : { name: match[1], version: match[2] }
}

async function fetchJson(url, headers = {}) {
  const response = await fetch(url, {
    headers: { accept: 'application/json', 'user-agent': USER_AGENT, ...headers },
  })
  if (!response.ok) {
    const error = new Error(`${String(response.status)} ${url}`)
    error.status = response.status
    throw error
  }
  return response.json()
}

async function npmManifest(name, version) {
  return fetchJson(`${REGISTRY}/${encodeURIComponent(name)}/${encodeURIComponent(version)}`)
}

async function npmDoc(name) {
  return fetchJson(`${REGISTRY}/${encodeURIComponent(name)}`)
}

async function download(url, path) {
  const response = await fetch(url, { headers: { 'user-agent': USER_AGENT }, redirect: 'follow' })
  if (!response.ok) {
    const error = new Error(`${String(response.status)} ${url}`)
    error.status = response.status
    throw error
  }
  await writeFile(path, Buffer.from(await response.arrayBuffer()))
}

function packageDir(work, name, version) {
  return join(work, 'pkgs', `${name.replace(/^@/, '').replace(/\//g, '-')}-${version}`)
}

async function extractPackage(work, name, version) {
  const dir = packageDir(work, name, version)
  try {
    await readdir(dir)
    return dir
  } catch {
    // not extracted yet
  }
  const manifest = await npmManifest(name, version)
  const tarball = join(work, 'tgz', `${name.replace(/^@/, '').replace(/\//g, '-')}-${version}.tgz`)
  await mkdir(dirname(tarball), { recursive: true })
  await download(manifest.dist.tarball, tarball)
  await mkdir(dir, { recursive: true })
  await exec('tar', ['-xzf', tarball, '-C', dir, '--strip-components=1'])
  return dir
}

async function diffPackage(work, name, from, to) {
  try {
    const before = await extractPackage(work, name, from)
    const after = await extractPackage(work, name, to)
    const diff = await diffTrees(before, after)
    const beforeManifest = JSON.parse(await readFile(join(before, 'package.json'), 'utf8'))
    const afterManifest = JSON.parse(await readFile(join(after, 'package.json'), 'utf8'))
    return {
      name,
      from,
      to,
      exists: true,
      dir: after,
      diff,
      summary: summarizeDiff(diff),
      manifest: manifestChanges(beforeManifest, afterManifest),
      beforeManifest,
      afterManifest,
    }
  } catch (error) {
    return {
      name,
      from,
      to,
      exists: false,
      reason: error instanceof Error ? error.message : String(error),
    }
  }
}

// ---------------------------------------------------------------------------
// plugin checks
// ---------------------------------------------------------------------------

export async function scanImports(dir) {
  const files = (await listFiles(dir)).filter(
    (file) => /\.(?:js|cjs|mjs)$/.test(file) && !file.endsWith('.map'),
  )
  const imports = new Map()
  for (const file of files) {
    const text = await readFile(join(dir, file), 'utf8')
    for (const match of text.matchAll(/@deepseek-ai\/[a-z0-9-]+/g)) {
      if (!imports.has(match[0])) imports.set(match[0], new Set())
      imports.get(match[0]).add(file)
    }
  }
  return imports
}

function clientEntry(manifest) {
  const exported = manifest?.exports?.['./client']
  if (typeof exported === 'string') return exported
  if (exported !== null && typeof exported === 'object') {
    return exported.default ?? exported.import ?? exported.require
  }
  return undefined
}

function checkPeers(peers, target, targetManifest) {
  return Object.entries(peers ?? {})
    .filter(([name]) => name.startsWith('@deepseek-ai/'))
    .map(([name, range]) => {
      let version = target
      let note = ''
      if (name === '@deepseek-ai/cordis') {
        const declared = targetManifest?.dependencies?.[name]
        version = lowestOfRange(declared)
        note = declared === undefined ? 'target does not declare cordis' : `target declares ${declared}`
      }
      return {
        name,
        range,
        version,
        ok: version !== undefined && satisfies(version, range),
        note,
      }
    })
}

async function analyseVariant(work, name, version, target, targetManifest, contractByName, role) {
  const manifest = await npmManifest(name, version)
  const dir = await extractPackage(work, name, version)
  const imports = await scanImports(dir)
  const imported = [...imports.keys()].filter((entry) => entry.startsWith('@deepseek-ai/')).sort()

  const contract = imported
    .map((entry) => contractByName.get(entry))
    .filter((entry) => entry !== undefined && entry.exists)

  const importsChanged = contract.filter(
    (entry) => entry.summary.added + entry.summary.removed + entry.summary.changed > 0,
  )

  const peers = checkPeers(manifest.peerDependencies, target, targetManifest)
  const breaks = []
  const notes = []

  for (const peer of peers) {
    if (!peer.ok) {
      breaks.push(
        `peer \`${peer.name} ${peer.range}\` does not admit ${peer.version ?? '(unknown)'}${peer.note === '' ? '' : ` (${peer.note})`}`,
      )
      continue
    }
    if (peer.name === '@deepseek-ai/cordis') continue
    try {
      await npmManifest(peer.name, target)
    } catch {
      breaks.push(`peer package \`${peer.name}\` is not published at ${target}`)
    }
  }

  const inject = manifest.dsh?.client?.inject ?? []
  for (const injected of inject) {
    try {
      await npmManifest(injected, target)
    } catch {
      breaks.push(`the client inject \`${injected}\` is not published at ${target}`)
    }
  }

  const patch = manifest.dsh?.bundle?.patch
  let bundlePatch = true
  if (patch !== undefined) {
    try {
      await readFile(join(dir, patch))
    } catch {
      bundlePatch = false
      breaks.push(`the bundle patch \`${patch}\` is missing from the published tarball`)
    }
  }

  const client = clientEntry(manifest)
  let clientExport = client !== undefined
  let glue = { loader: false, configRow: false }
  if (client !== undefined) {
    try {
      const text = await readFile(join(dir, client), 'utf8')
      glue = {
        loader: text.includes('__ModuleLoader__'),
        configRow: text.includes('plugins.row.config'),
      }
    } catch {
      clientExport = false
      breaks.push(`exports["./client"] points at \`${client}\`, which is missing from the tarball`)
    }
  } else {
    breaks.push('the manifest has no exports["./client"] entry')
  }

  for (const entry of importsChanged) {
    notes.push(
      `\`${entry.name}\` changed (${entry.summary.runtime} runtime file${entry.summary.runtime === 1 ? '' : 's'}${entry.summary.publicTypes === true ? ', public types changed' : ''})`,
    )
  }
  if (glue.configRow) {
    const manager = contractByName.get('@deepseek-ai/dsh-client-ui-plugin-manager')
    if (manager?.exists && manager.summary.added + manager.summary.removed + manager.summary.changed > 0) {
      notes.push('the client plugin manager changed; the `plugins.row.config` registration needs a click-through')
    }
  }

  return {
    role,
    version,
    manifest,
    imports: imported,
    contract,
    importsChanged,
    peers,
    breaks,
    notes,
    client: { export: client, glue, present: clientExport },
    bundlePatch,
    verdict: breaks.length > 0 ? 'blocked' : notes.length > 0 ? 'review' : 'compatible',
  }
}

/**
 * The same finding usually applies to every checked plugin version (the target
 * runtime is what changed).  Deduplicate it; keep the version prefix only when
 * the finding is version-specific.
 */
function mergeVariantMessages(variants, key) {
  const messages = new Map()
  for (const variant of variants) {
    for (const message of variant[key]) {
      if (!messages.has(message)) messages.set(message, new Set())
      messages.get(message).add(variant.version)
    }
  }
  return [...messages.entries()].map(([message, versions]) =>
    variants.length > 1 && versions.size < variants.length
      ? `${[...versions].join(', ')}: ${message}`
      : message,
  )
}

/**
 * A deployment can run either the catalog `spec` (fresh install, repair) or
 * npm `latest` (a suggested bot update). Both are checked; a verdict covers the
 * worse one.
 */
async function analysePlugin(work, key, entry, target, targetManifest, contractByName) {
  const label = PLUGIN_LABELS[key] ?? key
  const spec = parseNpmSpec(entry.spec ?? entry.ref)
  if (spec === undefined) {
    const breaks = [`plugins.json spec for ${key} is not exact`]
    return {
      key,
      label,
      name: key,
      variants: [
        {
          role: 'catalog',
          version: '?',
          peers: [],
          contract: [],
          importsChanged: [],
          breaks,
          notes: [],
          client: { present: false, export: undefined, glue: { loader: false, configRow: false } },
          bundlePatch: false,
        },
      ],
      breaks,
      notes: [],
      verdict: 'blocked',
    }
  }

  let latest
  try {
    const doc = await npmDoc(spec.name)
    latest = doc['dist-tags']?.latest
  } catch {
    // The catalog version still gets its own check below.
  }

  const wanted = [
    { role: 'catalog', version: spec.version },
    ...(latest !== undefined && latest !== spec.version ? [{ role: 'npm latest', version: latest }] : []),
  ]

  const variants = []
  for (const wantedVersion of wanted) {
    try {
      variants.push(
        await analyseVariant(work, spec.name, wantedVersion.version, target, targetManifest, contractByName, wantedVersion.role),
      )
    } catch (error) {
      variants.push({
        role: wantedVersion.role,
        version: wantedVersion.version,
        manifest: {},
        imports: [],
        contract: [],
        importsChanged: [],
        peers: [],
        breaks: [
          `${spec.name}@${wantedVersion.version} could not be checked (${error instanceof Error ? error.message : String(error)})`,
        ],
        notes: [],
        client: { present: false, glue: { loader: false, configRow: false } },
        bundlePatch: false,
        verdict: 'blocked',
      })
    }
  }

  const breaks = mergeVariantMessages(variants, 'breaks')
  const notes = mergeVariantMessages(variants, 'notes')

  return {
    key,
    label,
    name: spec.name,
    variants,
    breaks,
    notes,
    verdict: breaks.length > 0 ? 'blocked' : notes.length > 0 ? 'review' : 'compatible',
  }
}

// ---------------------------------------------------------------------------
// setup / upstream checks
// ---------------------------------------------------------------------------

async function fetchReleases(pinned, target) {
  const headers = process.env.GITHUB_TOKEN === undefined ? {} : { authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
  let releases = []
  try {
    releases = await fetchJson(`${GITHUB_API}/repos/${UPSTREAM_REPO}/releases?per_page=100`, headers)
  } catch {
    return []
  }
  return releases
    .map((release) => {
      const tag = String(release.tag_name ?? '')
      if (!tag.startsWith(UPSTREAM_TAG_PREFIX)) return undefined
      const version = tag.slice(UPSTREAM_TAG_PREFIX.length)
      if (!isReleaseTarget(version)) return undefined
      if (compareVersions(version, pinned) <= 0 || compareVersions(version, target) > 0) return undefined
      return {
        version,
        tag,
        publishedAt: release.published_at,
        url: release.html_url,
        bullets: englishBullets(release.body),
      }
    })
    .filter(Boolean)
    .sort((a, b) => compareVersions(a.version, b.version))
}

/** The English block of a bilingual release body, as a short bullet list. */
export function englishBullets(body) {
  if (typeof body !== 'string' || body.trim() === '') return []
  const parts = body.split(/<h3 id="en-[^"]*">/)
  const english = parts[1] ?? body
  const text = english
    .split(/<h3 id="cn-|Full Changelog/)
    .join('')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- '))
    .map((line) => line.slice(2).trim())
    .filter(Boolean)
}

async function fetchGuides(releases, targetTag) {
  const headers = process.env.GITHUB_TOKEN === undefined ? {} : { authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
  const guides = []
  for (const release of releases) {
    const path = `docs/upgrade-guide/v${release.version}`
    try {
      const entries = await fetchJson(
        `${GITHUB_API}/repos/${UPSTREAM_REPO}/contents/${path}?ref=${targetTag}`,
        headers,
      )
      for (const entry of entries) {
        if (entry.type === 'dir') guides.push({ release: release.version, name: entry.name, url: entry.html_url })
      }
    } catch {
      // A release without a guide directory is normal.
    }
  }
  return guides
}

async function fetchConfigCatalog(target) {
  const url = `https://raw.githubusercontent.com/${UPSTREAM_REPO}/${UPSTREAM_TAG_PREFIX}${target}/docs/config-catalog.md`
  try {
    const response = await fetch(url, { headers: { 'user-agent': USER_AGENT } })
    if (!response.ok) return { ok: false, reason: `HTTP ${String(response.status)}` }
    const text = await response.text()
    const begin = text.indexOf('config-catalog:@deepseek-ai/dsh-agent-default-model')
    if (begin < 0) return { ok: false, reason: 'agent-default-model missing from the catalog' }
    const section = text.slice(begin, text.indexOf('<!-- END GENERATED', begin))
    return {
      ok: true,
      provider: /\bprovider\b/.test(section),
      model: /\bmodel\b/.test(section),
      url,
    }
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) }
  }
}

async function readLibText(dir) {
  const files = (await listFiles(join(dir, 'lib'))).filter((file) => file.endsWith('.js'))
  let text = ''
  for (const file of files) text += `${await readFile(join(dir, 'lib', file), 'utf8')}\n`
  return text
}

async function deepChecks(work, target) {
  const home = join(work, 'dsh-home')
  await mkdir(home, { recursive: true })
  const env = { ...process.env, DSH_HOME: home, NO_COLOR: '1', npm_config_yes: 'true' }
  const run = async (args, timeout = 300_000) => {
    try {
      const { stdout, stderr } = await exec('npx', ['-y', `@deepseek-ai/dsh@${target}`, ...args], {
        env,
        timeout,
        maxBuffer: 8 * 1024 * 1024,
      })
      return { ok: true, output: String(stdout ?? '').trim(), stderr: String(stderr ?? '').trim() }
    } catch (error) {
      const stderr = typeof error === 'object' && error !== null ? String(error.stderr ?? '') : ''
      const message = error instanceof Error ? error.message : String(error)
      return { ok: false, output: '', stderr: (stderr || message).trim().split('\n').slice(-4).join(' ') }
    }
  }
  const version = await run(['--version'])
  const lastLine = version.output.split('\n').map((line) => line.trim()).filter(Boolean).at(-1) ?? ''
  version.matches = lastLine === target
  const exemptions = await run(['plugin', '--profile', 'watch', 'version-exemptions'])
  return { version, exemptions }
}

async function analyseSetup(work, pinned, target, contractByName, options) {
  const checks = []
  const dsh = contractByName.get('@deepseek-ai/dsh')
  const targetDir = dsh?.exists === true ? dsh.dir : undefined
  if (dsh?.exists === true) {
    checks.push({
      name: 'dsh package',
      status: 'pass',
      detail:
        `${dsh.summary.added + dsh.summary.removed + dsh.summary.changed} files changed: ` +
        `${dsh.summary.runtime} runtime under lib/` +
        `${dsh.summary.source > 0 ? `, ${dsh.summary.source} under src/` : ''}` +
        `${dsh.summary.docs > 0 ? `, ${dsh.summary.docs} under docs/ (install size)` : ''}`,
    })
  }
  let cli = {}
  if (targetDir !== undefined) {
    const text = await readLibText(targetDir)
    cli = {
      allowVersion: text.includes('allow-version'),
      versionExemptions: text.includes('version-exemptions'),
      acceptRisk: text.includes('accept-risk'),
      dshVersionFlag: text.includes('dsh-version'),
    }
  }
  const missingCli = Object.entries(cli).filter(([, present]) => !present).map(([name]) => name)
  if (targetDir !== undefined) {
    checks.push({
      name: 'setup CLI surface',
      status: missingCli.length === 0 ? 'pass' : 'fail',
      detail:
        missingCli.length === 0
          ? '`allow-version`, `version-exemptions`, `--accept-risk` and `--dsh-version` are present'
          : `missing: ${missingCli.join(', ')}`,
    })
  }
  checks.push({
    name: 'dsh bin',
    status: dsh?.afterManifest?.bin?.dsh === undefined ? 'fail' : 'pass',
    detail: dsh?.afterManifest?.bin?.dsh ?? 'the target package has no dsh bin',
  })
  const cordisBefore = dsh?.beforeManifest?.dependencies?.['@deepseek-ai/cordis']
  const cordisAfter = dsh?.afterManifest?.dependencies?.['@deepseek-ai/cordis']
  if (cordisAfter !== undefined) {
    checks.push({
      name: 'cordis range',
      status: 'pass',
      detail:
        cordisBefore === cordisAfter
          ? `${cordisAfter} (unchanged)`
          : `${cordisBefore ?? '(none)'} -> ${cordisAfter}`,
    })
  }
  for (const name of ['@deepseek-ai/dsh-plugin-manager', '@deepseek-ai/dsh-app-boot']) {
    const entry = contractByName.get(name)
    if (entry?.exists !== true) continue
    checks.push({
      name: `${name.split('/').pop()} package`,
      status: 'pass',
      detail: `${entry.summary.added + entry.summary.removed + entry.summary.changed} files changed (${entry.summary.runtime} runtime)`,
    })
  }
  const catalog = await fetchConfigCatalog(target)
  checks.push({
    name: 'model route config',
    status:
      catalog.ok !== true ? 'unknown' : catalog.provider === true && catalog.model === true ? 'pass' : 'fail',
    detail:
      catalog.ok === true
        ? `agent-default-model exposes ${catalog.provider ? 'provider' : 'no provider'} and ${catalog.model ? 'model' : 'no model'}`
        : `not checked: ${catalog.reason}`,
  })
  const deep = options.deep ? await deepChecks(work, target) : undefined
  if (deep !== undefined) {
    checks.push({
      name: '`dsh --version`',
      status: deep.version.ok && deep.version.matches === true ? 'pass' : 'fail',
      detail: deep.version.ok ? deep.version.output.split('\n').at(-1) : deep.version.stderr,
    })
    checks.push({
      name: '`dsh plugin version-exemptions`',
      status: deep.exemptions.ok ? 'pass' : 'fail',
      detail: deep.exemptions.ok ? 'answered' : deep.exemptions.stderr,
    })
  }
  return {
    checks,
    deep,
    cli,
    verdict: checks.some((check) => check.status === 'fail') ? 'blocked' : 'review',
  }
}

// ---------------------------------------------------------------------------
// rendering
// ---------------------------------------------------------------------------

const VERDICT_LABEL = {
  blocked: 'blocked',
  review: 'needs review',
  compatible: 'compatible',
}
const VERDICT_RANK = { compatible: 0, review: 1, blocked: 2 }

function worst(verdicts) {
  return verdicts.reduce(
    (current, next) => (VERDICT_RANK[next] > VERDICT_RANK[current] ? next : current),
    'compatible',
  )
}

function cell(value) {
  return String(value).replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

function table(headers, rows) {
  return [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.map(cell).join(' | ')} |`),
  ].join('\n')
}

function code(value) {
  return value === undefined || value === '' ? '—' : `\`${value}\``
}

function setupTo(version) {
  return `${version}-0.0.0`
}

export function renderReport(ctx, plugin) {
  const verdict = worst([ctx.setup.verdict, plugin.verdict])
  const multiple = plugin.variants.length > 1
  const checked = plugin.variants
    .map((variant) => `**${variant.version}** (${variant.role})`)
    .join(' and ')
  const lines = []
  lines.push(`# ${plugin.label} — DSH ${ctx.target} compatibility`)
  lines.push('')
  lines.push(
    `Prepared by the nightly upstream watch for setup **${ctx.setupTo}**. ` +
      `Baseline: setup ${ctx.setupFrom} (DSH ${ctx.pinned}); target DSH ${ctx.target}. ` +
      `${plugin.label} checked: ${checked}.`,
  )
  lines.push('')
  lines.push(`**Verdict: ${VERDICT_LABEL[verdict]}.** ${verdictLine(verdict, plugin)}`)
  lines.push('')

  lines.push('## Checks')
  lines.push('')
  const rows = []
  for (const variant of plugin.variants) {
    const prefix = multiple ? [variant.version] : []
    for (const peer of variant.peers) {
      rows.push([
        ...prefix,
        `peer ${code(peer.name)}`,
        peer.ok ? 'pass' : '**fail**',
        `${code(peer.range)} vs ${code(peer.version)}${peer.note === '' ? '' : ` — ${peer.note}`}`,
      ])
    }
    rows.push([
      ...prefix,
      'client bundle',
      variant.client.present ? 'pass' : '**fail**',
      variant.client.present
        ? `${code(variant.client.export)}${variant.client.glue.configRow ? ', `plugins.row.config` glue present' : ''}`
        : 'no usable `exports["./client"]`',
    ])
    rows.push([
      ...prefix,
      'bundle patch',
      variant.bundlePatch ? 'pass' : '**fail**',
      variant.bundlePatch ? 'present' : 'missing from the tarball',
    ])
    rows.push([
      ...prefix,
      'imported runtime',
      variant.contract.length === 0 ? 'pass' : variant.importsChanged.length === 0 ? 'pass' : 'review',
      variant.contract.length === 0
        ? 'no contract package is imported'
        : variant.importsChanged.length === 0
          ? 'none of the imported packages changed'
          : `${variant.importsChanged.length} of ${variant.contract.length} imported packages changed`,
    ])
  }
  const headers = multiple ? ['Version', 'Check', 'Result', 'Evidence'] : ['Check', 'Result', 'Evidence']
  lines.push(table(headers, rows))
  lines.push('')

  lines.push('## DSH changes this integration loads')
  lines.push('')
  const byPackage = new Map()
  for (const variant of plugin.variants) {
    for (const entry of variant.contract) if (!byPackage.has(entry.name)) byPackage.set(entry.name, entry)
  }
  const changeRows = [...byPackage.values()].map((entry) => [
    code(entry.name),
    String(entry.summary.added + entry.summary.removed + entry.summary.changed),
    entry.summary.runtime,
    entry.summary.publicTypes ? 'yes' : 'no',
    entry.summary.sample.length === 0 ? '—' : entry.summary.sample.slice(0, 3).map(code).join(', '),
  ])
  if (changeRows.length === 0) {
    lines.push('No contract package is imported by the published tarball.')
  } else {
    lines.push(table(['Package', 'Files', 'Runtime', 'Types', 'Sample'], changeRows))
    lines.push('')
    lines.push(
      '“Files” counts every added, removed or changed file in the published tarball ' +
        '(version-only `package.json` edits are ignored). “Runtime” excludes type ' +
        'declarations and source maps.',
    )
  }
  lines.push('')

  lines.push('## Breaks')
  lines.push('')
  if (plugin.breaks.length === 0) lines.push('None found by these checks.')
  else for (const entry of plugin.breaks) lines.push(`- ${entry}`)
  lines.push('')

  lines.push('## Needs review / UAT')
  lines.push('')
  if (plugin.notes.length === 0) lines.push('Nothing outside the automated checks.')
  else for (const entry of plugin.notes) lines.push(`- ${entry}`)
  lines.push('')

  lines.push('## Setup-side findings')
  lines.push('')
  lines.push(
    'These are shared by both integrations: `setup.sh` installs the runtime and ' +
      'writes the profile patch before either plugin loads.',
  )
  lines.push('')
  lines.push(
    table(
      ['Check', 'Result', 'Evidence'],
      ctx.setup.checks.map((check) => [
        check.name,
        check.status === 'pass' ? 'pass' : check.status === 'fail' ? '**fail**' : 'not checked',
        check.detail,
      ]),
    ),
  )
  lines.push('')

  if (ctx.releases.length > 0) {
    lines.push('## Upstream releases in range')
    lines.push('')
    for (const release of ctx.releases) {
      lines.push(`- ${code(release.version)} (${String(release.publishedAt ?? '').slice(0, 10)})${release.bullets.length === 0 ? '' : `: ${release.bullets[0]}`}`)
    }
    lines.push('')
  }

  if (ctx.guides.length > 0) {
    lines.push('## Upgrade guides in range')
    lines.push('')
    for (const guide of ctx.guides.slice(0, 12)) {
      lines.push(`- [\`${guide.name}\`](${guide.url ?? '#'}) (${guide.release})`)
    }
    if (ctx.guides.length > 12) lines.push(`- …and ${ctx.guides.length - 12} more in the upstream \`docs/upgrade-guide\` tree.`)
    lines.push('')
  }

  lines.push('## Before this can ship')
  lines.push('')
  lines.push('- [ ] Read the breaks and UAT notes above; none may be left unexplained.')
  lines.push('- [ ] Run `node --test *.test.mjs` and `bash -n setup.sh entrypoint.sh healthcheck.sh scripts/*.sh`.')
  lines.push('- [ ] Run the install and update paths in a disposable VM (`setup-vm-test`).')
  lines.push('- [ ] Load this plugin on the new runtime and exercise its page or bot commands.')
  lines.push('- [ ] Only then tag the prepared version; tags are immutable.')
  lines.push('')
  lines.push(
    `Generated ${ctx.generatedAt} by \`scripts/upstream-watch.mjs\`. ` +
      'Static checks unless `--deep` ran; see `docs/UPSTREAM-WATCH.md`.',
  )
  lines.push('')
  return lines.join('\n')
}

function verdictLine(verdict, plugin) {
  if (verdict === 'blocked') {
    return plugin.breaks.length > 0
      ? 'A hard contract check failed, so this integration cannot be assumed to load on the target.'
      : 'The setup itself failed a hard check; fix that before judging the integration.'
  }
  if (verdict === 'review') {
    return 'No hard break was found, but the changes below have to be exercised on the new runtime before release.'
  }
  return 'No contract change was found between the pinned and target releases.'
}

// ---------------------------------------------------------------------------
// preparing the release
// ---------------------------------------------------------------------------

export async function prepareVersion(root, from, to, context) {
  const changelogPath = join(root, 'CHANGELOG.md')
  const changelog = await readFile(changelogPath, 'utf8')
  const entryNeeded = !changelog.includes(`## ${to}`)
  if (entryNeeded && !changelog.includes(`## ${from}`)) {
    throw new Error(`CHANGELOG.md has no ${`## ${from}`} section to insert before`)
  }

  const changed = []
  const files = [
    'VERSION',
    'AGENTS.md',
    'README.md',
    'docs/VERSIONS.md',
    'docs/UAT.md',
    'docs/UPGRADE.md',
    'docs/SELF-UPDATE.md',
    'docs/UPSTREAM-WATCH.md',
  ]
  for (const file of files) {
    const path = join(root, file)
    let text
    try {
      text = await readFile(path, 'utf8')
    } catch {
      continue
    }
    if (file === 'VERSION') {
      if (text.trim() !== to) {
        await writeFile(path, `${to}\n`)
        changed.push(file)
      }
      continue
    }
    if (!text.includes(from)) continue
    await writeFile(path, text.split(from).join(to))
    changed.push(file)
  }

  // A few docs name the DSH part on its own (`0.2.1-rc.5`) rather than a setup
  // tag; they are the ones the release checklist expects to move.
  const before = splitSetupVersion(from).dsh
  const after = splitSetupVersion(to).dsh
  if (before !== after) {
    for (const file of ['README.md', 'docs/VERSIONS.md', 'docs/UPSTREAM-WATCH.md']) {
      const path = join(root, file)
      let text
      try {
        text = await readFile(path, 'utf8')
      } catch {
        continue
      }
      if (!text.includes(before)) continue
      await writeFile(path, text.split(before).join(after))
      if (!changed.includes(file)) changed.push(file)
    }
  }

  if (entryNeeded) {
    const marker = `## ${from}`
    await writeFile(changelogPath, changelog.replace(marker, `${renderChangelogEntry(context)}${marker}`))
    changed.push('CHANGELOG.md')
  }

  return changed
}

export function renderChangelogEntry(context) {
  const highlights = [...context.releases]
    .reverse()
    .flatMap((release) => release.bullets)
    .filter(Boolean)
    .slice(0, 3)
    .map((bullet) => {
      const line = bullet.replace(/\s+/g, ' ')
      if (line.length <= 220) return line
      return `${line.slice(0, 217).replace(/\s+\S*$/, '')}…`
    })
  const lines = []
  lines.push(`## ${context.setupTo}`)
  lines.push('')
  lines.push('### Changed')
  lines.push('')
  lines.push(
    `- **Aligned to DSH \`${context.target}\`.** This release installs the new DSH line and ` +
      'resets the product part to `0.0.0`; the setup’s tables and examples now name it.',
  )
  if (highlights.length > 0) {
    lines.push('- Upstream highlights:')
    for (const highlight of highlights) lines.push(`  - ${highlight}`)
  }
  lines.push(
    '- Compatibility evidence and residual risks: ' +
      '[Telegram connector](TG-CONNECTOR-INCOMPATIBILITIES.md), ' +
      '[Penpot plugin](PENPOT-PLUGIN-INCOMPATIBILITIES.md).',
  )
  lines.push('')
  return `${lines.join('\n')}\n`
}

// ---------------------------------------------------------------------------
// orchestration
// ---------------------------------------------------------------------------

async function isClean(root) {
  try {
    const { stdout } = await exec('git', ['status', '--porcelain'], { cwd: root })
    return String(stdout).trim() === ''
  } catch {
    return true
  }
}

async function run(options) {
  const root = repoRoot
  const generatedAt = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
  const setupFrom = (await readFile(join(root, 'VERSION'), 'utf8')).trim()
  const { dsh: pinned } = splitSetupVersion(setupFrom)
  const catalog = JSON.parse(await readFile(join(root, 'plugins.json'), 'utf8'))

  const dshDoc = await npmDoc('@deepseek-ai/dsh')
  const versions = Object.keys(dshDoc.versions ?? {})
  const target = options.target ?? pickTarget(versions, pinned)
  if (target === undefined || compareVersions(target, pinned) <= 0) {
    return { state: 'current', pinned, setupFrom, generatedAt, target: undefined }
  }
  if (!versions.includes(target)) throw new Error(`DSH ${target} is not published`)
  if (options.mode === 'prepare' && !options.allowDirty && !(await isClean(root))) {
    throw new Error('working tree is dirty; commit or stash first, or pass --allow-dirty')
  }

  const work = await mkdtemp(join(tmpdir(), 'dsh-upstream-watch-'))
  try {
    const targetManifest = await npmManifest('@deepseek-ai/dsh', target)
    const contract = []
    for (const name of CONTRACT_PACKAGES) contract.push(await diffPackage(work, name, pinned, target))
    const contractByName = new Map(contract.map((entry) => [entry.name, entry]))

    const releases = await fetchReleases(pinned, target)
    const guides = await fetchGuides(releases, `${UPSTREAM_TAG_PREFIX}${target}`)
    const setup = await analyseSetup(work, pinned, target, contractByName, options)

    const plugins = {}
    for (const [key, entry] of Object.entries(catalog.plugins ?? {})) {
      plugins[key] = await analysePlugin(work, key, entry, target, targetManifest, contractByName)
    }

    const context = {
      generatedAt,
      pinned,
      target,
      setupFrom,
      setupTo: setupTo(target),
      releases,
      guides,
      setup,
      plugins,
      contract,
    }

    const files = []
    for (const [key, plugin] of Object.entries(plugins)) {
      const report = renderReport(context, plugin)
      if (options.mode === 'prepare') {
        await writeFile(join(root, REPORT_FILES[key]), report)
        files.push(REPORT_FILES[key])
      } else if (options.outDir !== undefined) {
        await mkdir(options.outDir, { recursive: true })
        await writeFile(join(options.outDir, REPORT_FILES[key].split('/').pop()), report)
      }
    }

    if (options.mode === 'prepare') {
      files.push(...(await prepareVersion(root, setupFrom, context.setupTo, context)))
    }

    const result = {
      state: options.mode === 'prepare' ? 'prepared' : 'checked',
      generatedAt,
      pinned,
      target,
      setupFrom,
      setupTo: context.setupTo,
      branch: `nightly/dsh-${target}`,
      setupVerdict: setup.verdict,
      plugins: Object.fromEntries(
        Object.entries(plugins).map(([key, plugin]) => [
          key,
          {
            label: plugin.label,
            versions: plugin.variants.map((variant) => variant.version),
            verdict: worst([setup.verdict, plugin.verdict]),
            breaks: plugin.breaks,
            notes: plugin.notes,
          },
        ]),
      ),
      overall: worst([setup.verdict, ...Object.values(plugins).map((plugin) => plugin.verdict)]),
      files,
    }

    return result
  } finally {
    if (!options.keep) await rm(work, { recursive: true, force: true })
  }
}

function report(result) {
  if (result.state === 'current') {
    console.log(`upstream-watch: no new release; still DSH ${result.pinned} (checked ${result.generatedAt})`)
    return
  }
  const verb = result.state === 'prepared' ? 'prepared' : 'checked'
  console.log(`upstream-watch: DSH ${result.pinned} -> ${result.target}; ${verb} ${result.setupTo}`)
  for (const [key, plugin] of Object.entries(result.plugins)) {
    console.log(`  ${key} ${plugin.versions.join('/')}: ${plugin.verdict}`)
    for (const entry of plugin.breaks) console.log(`    break: ${entry}`)
  }
  console.log(`  overall: ${result.overall}`)
}

function usage() {
  console.log(`usage: node scripts/upstream-watch.mjs [--check|--prepare] [options]

  --check             report only (default)
  --prepare           write the reports and the prepared version bump
  --target <version>  analyze a specific DSH release instead of the newest
  --deep              run the target CLI in a throwaway DSH_HOME
  --allow-dirty       let --prepare write into a dirty working tree
  --result <path>     write the machine-readable result
  --out-dir <dir>     write the two reports here instead of the repository
  --keep              keep the temporary download directory`)
}

export async function main(argv = process.argv.slice(2)) {
  const options = {
    mode: 'check',
    target: undefined,
    deep: false,
    result: undefined,
    outDir: undefined,
    allowDirty: false,
    keep: false,
  }
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    switch (argument) {
      case '--check':
        options.mode = 'check'
        break
      case '--prepare':
        options.mode = 'prepare'
        break
      case '--deep':
        options.deep = true
        break
      case '--allow-dirty':
        options.allowDirty = true
        break
      case '--keep':
        options.keep = true
        break
      case '--help':
        usage()
        return undefined
      case '--target':
        options.target = argv[++index]
        break
      case '--result':
        options.result = argv[++index]
        break
      case '--out-dir':
        options.outDir = argv[++index]
        break
      default:
        throw new Error(`unknown option ${argument}`)
    }
  }

  const result = await run(options)
  if (options.result !== undefined) await writeFile(options.result, `${JSON.stringify(result, null, 2)}\n`)
  report(result)
  return result
}

if (process.argv[1] !== undefined && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch((error) => {
    console.error(`upstream-watch: ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  })
}
