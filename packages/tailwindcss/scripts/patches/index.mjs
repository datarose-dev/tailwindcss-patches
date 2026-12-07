import obfuscate from './obfuscate.mjs'

/**
 * Patches are applied in order after the upstream distribution is copied to
 * `dist/upstream`. Add a module to this list to ship another patch.
 */
export const patches = [obfuscate]
