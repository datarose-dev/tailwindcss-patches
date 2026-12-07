import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  escapeClassName,
  getMapping,
  obfuscateCss,
  obfuscatedName,
  rewriteClassAttributes,
} from '../dist/obfuscate.mjs'
import { compile } from '../dist/lib.mjs'

const packageDir = join(dirname(fileURLToPath(import.meta.url)), '..')
const upstreamDir = join(packageDir, 'dist', 'upstream')

async function compileCss(candidates) {
  const compiler = await compile('@import "tailwindcss";', {
    base: upstreamDir,
    loadStylesheet: async (id, base) => {
      const path = id === 'tailwindcss' ? join(upstreamDir, 'index.css') : join(base, id)
      return { path, base, content: await readFile(path, 'utf8') }
    },
  })
  return compiler.build(candidates)
}

test('escapes class names the same way Tailwind does', () => {
  assert.equal(escapeClassName('p-4'), 'p-4')
  assert.equal(escapeClassName('-mt-2'), '-mt-2')
  assert.equal(escapeClassName('md:flex'), 'md\\:flex')
  assert.equal(escapeClassName('w-1/2'), 'w-1\\/2')
  assert.equal(escapeClassName('p-0.5'), 'p-0\\.5')
  assert.equal(escapeClassName('bg-[#fff]'), 'bg-\\[\\#fff\\]')
  assert.equal(escapeClassName('2xl:flex'), '\\32 xl\\:flex')
})

test('renames selectors without touching longer class names', () => {
  process.env.TAILWINDCSS_OBFUSCATE_SEED = 'alpha'
  const css = '.p-4{padding:1rem}.p-40{padding:10rem}.flex{display:flex}'
  const output = obfuscateCss(css, ['p-4', 'flex'])

  assert.ok(!output.includes('.p-4{'))
  assert.ok(output.includes('.p-40{padding:10rem}'))
  assert.ok(!output.includes('.flex{'))
  assert.match(output, /\.x[a-z0-9]{8}\{padding:1rem\}/)
})

test('maps deterministically per seed and differently across seeds', () => {
  const first = obfuscatedName('p-4', 'alpha')
  const second = obfuscatedName('p-4', 'alpha')
  const other = obfuscatedName('p-4', 'beta')

  assert.equal(first, second)
  assert.notEqual(first, other)
  assert.match(first, /^x[a-z0-9]{8}$/)
})

test('obfuscates a real Tailwind build and records the mapping', async () => {
  process.env.TAILWINDCSS_OBFUSCATE_SEED = 'e2e'
  const css = await compileCss(['p-4', 'hover:bg-red-500', 'flex'])
  const mapping = getMapping('e2e')

  assert.ok(!css.includes('.p-4'))
  assert.ok(!css.includes('.flex'))
  assert.match(css, new RegExp(`\\.${mapping.get('p-4')}\\s*\\{`))
  assert.ok(css.includes(mapping.get('hover:bg-red-500')))
})

test('rewrites static class attributes with the recorded mapping', () => {
  const mapping = new Map([['p-4', 'xabcdefgh']])

  assert.equal(
    rewriteClassAttributes('<div class="p-4 flex"></div>', mapping),
    '<div class="xabcdefgh flex"></div>',
  )
  assert.equal(
    rewriteClassAttributes('<div className="p-4"></div>', mapping),
    '<div className="xabcdefgh"></div>',
  )
  assert.equal(
    rewriteClassAttributes('<div class="unknown"></div>', mapping),
    '<div class="unknown"></div>',
  )
})
