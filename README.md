# tailwindcss-patches

Patches for Tailwind CSS v4, published as a drop-in replacement package.

The published package is `@datarose/tailwindcss`. It mirrors the upstream
version it was built from and adds build-time class name obfuscation, so the
CSS and the markup use random names that change on every build.

## Layout

- `packages/tailwindcss` — the published package. Its sources are TypeScript and
  compile to `dist` during the build. `scripts/build.mjs` copies the upstream
  `tailwindcss` distribution into `dist/upstream` and then applies every patch
  directory under `packages/tailwindcss/patches`.

## Patch files

A patch is a directory with a `patch.json` manifest and the files it installs:

```
patches/obfuscate/
  patch.json
  files/lib.mjs
  files/lib.cjs
  files/lib.d.mts
```

```json
{
  "name": "obfuscate",
  "description": "Rewrites generated class selectors and exposes the class mapping.",
  "files": [
    { "from": "files/lib.mjs", "to": "lib.mjs" }
  ],
  "remove": []
}
```

`from` is relative to the patch directory, `to` is relative to the package
`dist`. Both are checked and must stay inside their directory. Directories are
applied in name order, so prefix a patch with a number when it has to run
before another one. The upstream tree itself is never modified, so updating it
means changing the pinned `tailwindcss` version and running the tests.

This is the smallest mechanism that fits the problem: the upstream entry points
are generated files, and a patch only replaces or adds whole files. For source
forks that carry real edits, unified diffs applied with `git apply`, or a
vendored upstream tree merged with `git subtree`, are the established
alternatives. Both keep upstream history; neither needs a TypeScript-specific
tool.

## Build and test

```sh
pnpm install
pnpm build
pnpm test
```

`pnpm test` rebuilds the package and runs the `node:test` suite in
`packages/tailwindcss/test`.

## Using the patched package

The package must be resolved wherever `tailwindcss` is imported, including the
nested copy inside `@tailwindcss/node`. With npm, an override does that:

```json
{
  "dependencies": {
    "@datarose/tailwindcss": "file:../tailwindcss/packages/tailwindcss"
  },
  "overrides": {
    "tailwindcss": "file:../tailwindcss/packages/tailwindcss"
  }
}
```

Then add the plugin after the Tailwind plugin:

```js
import tailwindcss from '@tailwindcss/vite'
import obfuscate from '@datarose/tailwindcss/vite'

export default {
  plugins: [tailwindcss(), obfuscate()],
}
```

`pnpm.overrides` with a `file:` specifier did not replace the transitive copy in
testing, so the override example above uses npm. A published release can be
aliased with `npm:@datarose/tailwindcss@<version>` instead of a path.

See `packages/tailwindcss/README.md` for the options, the exported helpers and
the current limitations.

## License

AGPL-3.0-or-later. Upstream Tailwind CSS is MIT licensed; its license text is
kept in `packages/tailwindcss/dist/upstream/LICENSE` in built artifacts.
