import { compile as compileUpstream } from './upstream/lib.mjs'
import { obfuscateCss } from './obfuscate.js'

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
