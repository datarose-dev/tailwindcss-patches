export interface ObfuscateOptions {
  /** Fixed seed. Defaults to `TAILWINDCSS_OBFUSCATE_SEED`, then a random value per build. */
  seed?: string
  /** Directory to rewrite, relative to the Vite root. Defaults to `build.outDir`. */
  dir?: string
}

export interface ObfuscatePlugin {
  name: string
  apply: 'build'
  enforce: 'post'
  [key: string]: unknown
}

export default function obfuscate(options?: ObfuscateOptions): ObfuscatePlugin
