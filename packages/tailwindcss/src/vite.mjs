import { randomUUID } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { SEED_ENV, getMapping, getSeed, rewriteClassAttributes } from './obfuscate.mjs'

const REWRITABLE = /\.(?:html|js|mjs|cjs)$/

async function* walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  for (const entry of entries) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) yield* walk(path)
    else if (entry.isFile()) yield path
  }
}

/**
 * Rewrites static `class` / `className` attribute values in the built assets
 * with the obfuscated names produced by the patched compiler.
 */
export default function obfuscate(options = {}) {
  let outDir = ''

  return {
    name: 'tailwindcss-obfuscate',
    apply: 'build',
    enforce: 'post',

    config() {
      if (!getSeed()) {
        process.env[SEED_ENV] = options.seed || randomUUID()
      }
    },

    configResolved(config) {
      outDir = resolve(config.root, options.dir || config.build.outDir)
    },

    async closeBundle() {
      const mapping = getMapping()
      if (!outDir || mapping.size === 0) return

      for await (const file of walk(outDir)) {
        if (!REWRITABLE.test(file)) continue
        const source = await readFile(file, 'utf8')
        const next = rewriteClassAttributes(source, mapping)
        if (next !== source) await writeFile(file, next)
      }
    },
  }
}
