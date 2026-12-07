import { createHash } from 'node:crypto'

const PREFIX = 'x'
const LENGTH = 8
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789'

export const SEED_ENV = 'TAILWINDCSS_OBFUSCATE_SEED'

type State = {
  forward: Map<string, string>
  reverse: Map<string, string>
}

const states = new Map<string, State>()

export function getSeed(): string {
  return process.env[SEED_ENV] ?? ''
}

function state(seed: string): State {
  let current = states.get(seed)
  if (!current) {
    current = { forward: new Map(), reverse: new Map() }
    states.set(seed, current)
  }
  return current
}

export function obfuscatedName(className: string, seed: string = getSeed()): string {
  if (!seed) return className

  const current = state(seed)
  const cached = current.forward.get(className)
  if (cached) return cached

  for (let attempt = 0; attempt < 100; attempt++) {
    const digest = createHash('sha256').update(seed).update('\0').update(className)
    if (attempt > 0) digest.update('\0').update(String(attempt))
    const hash = digest.digest()
    let name = PREFIX
    for (let index = 0; index < LENGTH; index++) {
      name += ALPHABET[hash[index] % ALPHABET.length]
    }
    if (current.reverse.has(name) && current.reverse.get(name) !== className) continue
    current.forward.set(className, name)
    current.reverse.set(name, className)
    return name
  }

  throw new Error(`Could not generate a unique obfuscated name for "${className}"`)
}

export function escapeClassName(className: string): string {
  let escaped = ''
  for (const character of className) {
    const code = character.codePointAt(0)!
    if (/[A-Za-z0-9_-]/.test(character)) escaped += character
    else if (code > 127) escaped += `\\${code.toString(16)} `
    else escaped += `\\${character}`
  }

  if (/^[0-9]/.test(className)) {
    escaped = `\\${className.codePointAt(0)!.toString(16)} ${escaped.slice(1)}`
  }

  return escaped
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function obfuscateCss(css: string, candidates: readonly string[]): string {
  const seed = getSeed()
  if (!seed || candidates.length === 0) return css

  const unique = [...new Set(candidates)].sort((left, right) => right.length - left.length)
  let output = css

  for (const candidate of unique) {
    const from = `.${escapeClassName(candidate)}`
    const to = `.${obfuscatedName(candidate, seed)}`
    output = output.replace(new RegExp(`${escapeRegExp(from)}(?![A-Za-z0-9_-])`, 'g'), to)
  }

  return output
}

export function getMapping(seed: string = getSeed()): Map<string, string> {
  const mapping = new Map<string, string>()
  const current = states.get(seed)
  if (current) {
    for (const [name, className] of current.reverse) mapping.set(className, name)
  }
  return mapping
}

export function rewriteClassAttributes(code: string, mapping: Map<string, string> | undefined): string {
  if (!mapping || mapping.size === 0) return code

  return code.replace(
    /(\bclass(?:Name)?\s*=\s*)(["'`])([^"'`]*?)\2/g,
    (match, prefix: string, quote: string, value: string) => {
      const next = value.replace(/[^\s]+/g, (token) => mapping.get(token) || token)
      return next === value ? match : `${prefix}${quote}${next}${quote}`
    },
  )
}
