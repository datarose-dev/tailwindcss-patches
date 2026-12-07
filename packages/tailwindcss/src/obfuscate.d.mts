export declare const SEED_ENV: 'TAILWINDCSS_OBFUSCATE_SEED'

export declare function getSeed(): string

export declare function obfuscatedName(className: string, seed?: string): string

export declare function escapeClassName(className: string): string

export declare function obfuscateCss(css: string, candidates: string[]): string

export declare function getMapping(seed?: string): Map<string, string>

export declare function rewriteClassAttributes(code: string, mapping: Map<string, string>): string
