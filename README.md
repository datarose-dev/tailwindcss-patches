# tailwindcss-patches

Patches for Tailwind CSS v4, published as a drop-in replacement package.

The published package is `@datarose/tailwindcss`. It mirrors the upstream
version it was built from and adds build-time class name obfuscation, so the
CSS and the markup use random names that change on every build.

## Layout

- `packages/tailwindcss` — the published package. `scripts/build.mjs` copies the
  upstream `tailwindcss` distribution into `dist/upstream` and applies every
  patch registered in `scripts/patches/index.mjs`.
- `crates` — Rust crates, for patch tooling that needs to work with Tailwind's
  internals directly. Empty for now.

Patches are separate modules with a `name`, a `description` and an `apply`
function. Adding one means creating a module and listing it in
`scripts/patches/index.mjs`; the build output is the upstream distribution with
every registered patch applied in order.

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
