import { randomUUID } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { Plugin, ResolvedConfig } from 'vite'
import { SEED_ENV, getMapping, getSeed, rewriteClassAttributes } from './obfuscate.js'

const REWRITABLE = /\.(?:html|js|mjs|cjs)$/

export interface ObfuscateOptions {
  /** Fixed seed. Defaults to a new random seed for every build. */
  seed?: string
  /** Directory to rewrite after the build. Defaults to `build.outDir`. */
  dir?: string
}

async function* walk(directory: string): AsyncGenerator<string> {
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
export default function obfuscate(options: ObfuscateOptions = {}): Plugin {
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

    configResolved(config: ResolvedConfig) {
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
