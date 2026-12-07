import obfuscate from './obfuscate.cjs'

export const {
  SEED_ENV,
  escapeClassName,
  obfuscatedName,
  obfuscateCss,
  getMapping,
  getSeed,
  rewriteClassAttributes,
} = obfuscate
