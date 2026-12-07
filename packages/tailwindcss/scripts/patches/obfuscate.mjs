import { cp, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const ESM_ENTRY = `import { compile as compileUpstream } from './upstream/lib.mjs'
import { obfuscateCss } from './obfuscate.mjs'

export * from './upstream/lib.mjs'
export { default } from './upstream/lib.mjs'

export async function compile(css, options) {
  const result = await compileUpstream(css, options)
  return {
    ...result,
    build(candidates) {
      return obfuscateCss(result.build(candidates), candidates)
    },
  }
}
`

const CJS_ENTRY = `'use strict'

const upstream = require('./upstream/lib.js')
const { obfuscateCss } = require('./obfuscate.cjs')

const compile = async (css, options) => {
  const result = await upstream.compile(css, options)
  return {
    ...result,
    build(candidates) {
      return obfuscateCss(result.build(candidates), candidates)
    },
  }
}

module.exports = { ...upstream, compile }
`

const TYPES_ENTRY = `export * from './upstream/lib.mjs'
export { default } from './upstream/lib.mjs'
`

const RUNTIME_FILES = [
  'obfuscate.cjs',
  'obfuscate.mjs',
  'obfuscate.d.mts',
  'vite.mjs',
  'vite.d.mts',
]

export const name = 'obfuscate'
export const description = 'Rewrites generated class selectors and exposes the class mapping.'

/**
 * Replaces the package entry points with wrappers that obfuscate generated
 * class selectors, and ships the runtime helpers next to them.
 *
 * @param {{ pkgDir: string, dist: string }} context
 */
export default async function obfuscatePatch({ pkgDir, dist }) {
  for (const file of RUNTIME_FILES) {
    await cp(join(pkgDir, 'src', file), join(dist, file))
  }

  await writeFile(join(dist, 'lib.mjs'), ESM_ENTRY)
  await writeFile(join(dist, 'lib.js'), CJS_ENTRY)
  await writeFile(join(dist, 'lib.d.mts'), TYPES_ENTRY)
}
