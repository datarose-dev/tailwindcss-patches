import { cp, mkdir, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { patches } from './patches/index.mjs'

const pkgDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const upstreamDir = dirname(require.resolve('tailwindcss/package.json'))
const dist = join(pkgDir, 'dist')
const upstreamOut = join(dist, 'upstream')

await rm(dist, { recursive: true, force: true })
await mkdir(upstreamOut, { recursive: true })

await cp(join(upstreamDir, 'dist'), upstreamOut, { recursive: true })
for (const file of ['index.css', 'preflight.css', 'theme.css', 'utilities.css', 'LICENSE']) {
  await cp(join(upstreamDir, file), join(upstreamOut, file))
}

for (const patch of patches) {
  await patch({ pkgDir, dist })
  console.log(`applied patch: ${patch.name}`)
}

console.log(`built ${dist} from tailwindcss ${require('tailwindcss/package.json').version}`)
