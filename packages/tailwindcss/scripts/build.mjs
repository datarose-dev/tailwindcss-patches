import { execFile } from 'node:child_process'
import { cp, mkdir, rename, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { applyPatches } from './apply-patches.mjs'

const run = promisify(execFile)
const pkgDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const upstreamDir = dirname(require.resolve('tailwindcss/package.json'))
const tsc = join(dirname(require.resolve('typescript/package.json')), 'bin', 'tsc')
const dist = join(pkgDir, 'dist')
const cjs = join(pkgDir, '.cjs')
const upstreamOut = join(dist, 'upstream')

await rm(dist, { recursive: true, force: true })
await rm(cjs, { recursive: true, force: true })
await mkdir(upstreamOut, { recursive: true })

await cp(join(upstreamDir, 'dist'), upstreamOut, { recursive: true })
for (const file of [
  'package.json',
  'index.css',
  'preflight.css',
  'theme.css',
  'utilities.css',
  'LICENSE',
]) {
  await cp(join(upstreamDir, file), join(upstreamOut, file))
}

await run(process.execPath, [tsc, '-p', 'tsconfig.build.json'], { cwd: pkgDir })
await run(process.execPath, [tsc, '-p', 'tsconfig.cjs.json'], { cwd: pkgDir })
await rename(join(cjs, 'obfuscate.js'), join(dist, 'obfuscate.cjs'))
await rm(cjs, { recursive: true, force: true })

await applyPatches({ pkgDir, dist })

console.log(`built ${dist} from tailwindcss ${require('tailwindcss/package.json').version}`)
