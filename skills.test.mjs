/**
 * The shipped skill catalog: curated skills plus the vendored Android skills.
 *
 * DSH discovers skills one level deep (`<root>/<name>/SKILL.md`) and keys them
 * by the frontmatter name, so a broken frontmatter or a duplicate name silently
 * drops a skill from the catalog. These tests pin the shape, the Apache license
 * copies, and the provenance file.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

async function skillDirs(root) {
  const entries = await readdir(join(here, root), { withFileTypes: true })
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()
}

async function frontmatter(dir) {
  const text = await readFile(join(here, dir, 'SKILL.md'), 'utf8')
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text)
  assert.ok(match, `${dir}/SKILL.md has no frontmatter`)
  const block = match[1]
  const name = /^name:\s*(.+)$/m.exec(block)?.[1]?.trim().replace(/^["']|["']$/g, '')
  const description = /^description:\s*/m.test(block)
  return { name, description }
}

test('every shipped skill has a kebab-case name that matches its directory', async () => {
  for (const root of ['skills', 'vendor/android-skills']) {
    for (const dir of await skillDirs(root)) {
      const { name, description } = await frontmatter(join(root, dir))
      assert.ok(name, `${root}/${dir} has no name`)
      assert.match(name, KEBAB, `${root}/${dir} name is not kebab-case`)
      assert.equal(name, dir, `${root}/${dir} name does not match its directory`)
      assert.ok(description, `${root}/${dir} has no description`)
    }
  }
})

test('curated and vendored skills do not shadow each other', async () => {
  const curated = await skillDirs('skills')
  const vendored = await skillDirs('vendor/android-skills')
  const all = [...curated, ...vendored]
  assert.equal(new Set(all).size, all.length, `duplicate skill names: ${all.join(', ')}`)
})

test('the podman skill covers tagging and dangling-stage cleanup', async () => {
  const text = await readFile(join(here, 'skills', 'podman', 'SKILL.md'), 'utf8')
  assert.match(text, /podman build -t/)
  assert.match(text, /multi-stage/)
  assert.match(text, /dangling/i)
  assert.match(text, /podman image prune -f/)
  assert.match(text, /podman image prune -a/)
  assert.match(text, /do not run.*concurrently/is)
})

test('the Android skill keeps projects on the shared SDK', async () => {
  const text = await readFile(join(here, 'skills', 'android-shared-sdk', 'SKILL.md'), 'utf8')
  assert.match(text, /\/opt\/dsh-devtools\/android-sdk/)
  assert.match(text, /local\.properties/)
  assert.match(text, /system-images/)
  assert.match(text, /Do not commit `local\.properties`/)
  assert.match(text, /AVDs are user state/)
})

test('the vendored Android skills keep their Apache license and provenance', async () => {
  const vendored = await skillDirs('vendor/android-skills')
  assert.ok(vendored.length >= 40, `expected the full Android skill set, found ${vendored.length}`)
  for (const dir of vendored) {
    const license = await stat(join(here, 'vendor/android-skills', dir, 'LICENSE.txt'))
    assert.ok(license.isFile(), `${dir} has no LICENSE.txt`)
  }
  const upstream = await readFile(join(here, 'vendor/android-skills/UPSTREAM.md'), 'utf8')
  assert.match(upstream, /android\/skills/, 'UPSTREAM.md does not name the source')
  assert.match(upstream, /\b[0-9a-f]{40}\b/, 'UPSTREAM.md does not pin a commit')
  const stated = Number(/Skills:\s*(\d+)/.exec(upstream)?.[1])
  assert.equal(stated, vendored.length, 'UPSTREAM.md skill count does not match the directory')
})
