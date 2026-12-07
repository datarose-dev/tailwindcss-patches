# @datarose/tailwindcss

A Tailwind CSS v4 distribution with build-time class name obfuscation.

The package version matches the upstream `tailwindcss` version it was built
from. It exposes the same entry points, so it can replace `tailwindcss` through
an override or an alias.

## How it works

The build copies the upstream distribution into `dist/upstream` and writes a
wrapper at `dist/lib.mjs` (and `dist/lib.js`). The wrapper re-exports everything
from upstream and replaces `compile`: the returned `build(candidates)` runs the
upstream build, then rewrites the generated selectors from the readable utility
names to obfuscated ones.

Names are derived from a seed and the original class name:

- with `TAILWINDCSS_OBFUSCATE_SEED` set, a class always maps to the same name;
- without a seed, the compiler and the helpers leave everything unchanged.

The Vite plugin sets a fresh random seed for each build unless one is given, so
every release gets a different mapping.

## Install

```sh
npm install -D @datarose/tailwindcss
```

Resolve it wherever `tailwindcss` is imported. The nested copy inside
`@tailwindcss/node` has to be replaced too, which an override does:

```json
{
  "overrides": {
    "tailwindcss": "npm:@datarose/tailwindcss@4.3.5"
  }
}
```

With a local checkout, use a path instead:

```json
{
  "overrides": {
    "tailwindcss": "file:../tailwindcss/packages/tailwindcss"
  }
}
```

## Vite

```js
import tailwindcss from '@tailwindcss/vite'
import obfuscate from '@datarose/tailwindcss/vite'

export default {
  plugins: [tailwindcss(), obfuscate()],
}
```

The plugin runs only for builds. In `closeBundle` it walks the output directory
and rewrites class and `className` attributes in emitted `.html`, `.js`, `.mjs`
and `.cjs` files, using the mapping the compiler recorded during the build.

Options:

| option | default | meaning |
| --- | --- | --- |
| `seed` | random per build | fixed seed, useful for reproducible output |
| `dir` | `build.outDir` | directory to rewrite after the build |

Set the seed yourself for reproducible builds:

```js
obfuscate({ seed: process.env.RELEASE_SEED })
```

Or set `TAILWINDCSS_OBFUSCATE_SEED` before the compiler runs. When the variable
is unset, nothing is obfuscated, so development builds stay readable.

## Helpers

```js
import {
  obfuscatedName,
  obfuscateCss,
  getMapping,
  rewriteClassAttributes,
} from '@datarose/tailwindcss/obfuscate'
```

- `obfuscatedName(className, seed?)` — the obfuscated name for one class.
- `obfuscateCss(css, candidates, seed?)` — rewrites selectors for the given
  candidate list.
- `getMapping(seed?)` — the recorded `className -> obfuscated` map for a seed.
- `rewriteClassAttributes(code, mapping)` — rewrites class and `className`
  attribute values in a string.

## Limitations

- Only Tailwind-generated classes are renamed. A class that Tailwind does not
  emit has no mapping and stays as written.
- Markup rewriting covers `class` and `className` attribute values in emitted
  HTML and JavaScript. Classes built at runtime, or placed in other attributes,
  are not rewritten.
- Obfuscation is deterrence, not protection. It makes the compiled frontend
  harder to read and copy; it does not prevent downloading the bundle.
- Dev server output is not rewritten.

## License

AGPL-3.0-or-later. The copied upstream distribution keeps its own MIT license at
`dist/upstream/LICENSE`.
