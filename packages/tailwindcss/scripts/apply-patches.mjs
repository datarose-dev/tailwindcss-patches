import { copyFile, mkdir, readdir, readFile, rm } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'

const PATCH_MANIFEST = 'patch.json'

/**
 * A patch is a directory under `patches/` with a `patch.json` manifest and the
 * files it installs. Directories are applied in name order, so a patch that
 * has to run before another gets a numeric prefix.
 *
 * @param {{ pkgDir: string, dist: string }} context
 */
export async function applyPatches({ pkgDir, dist }) {
  const patchesDir = join(pkgDir, 'patches')
  const entries = await readdir(patchesDir, { withFileTypes: true })
  const names = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()

  for (const name of names) {
    const directory = join(patchesDir, name)
    const manifest = await readManifest(directory, name)
    await applyPatch(directory, dist, manifest)
    console.log(`applied patch: ${manifest.name} (${manifest.files.length} files)`)
  }
}

async function readManifest(directory, directoryName) {
  let raw
  try {
    raw = await readFile(join(directory, PATCH_MANIFEST), 'utf8')
  } catch {
    throw new Error(`Patch "${directoryName}" has no ${PATCH_MANIFEST}`)
  }

  const manifest = JSON.parse(raw)
  if (manifest.name !== directoryName) {
    throw new Error(`Patch "${directoryName}" declares name "${manifest.name}"`)
  }
  if (!Array.isArray(manifest.files)) {
    throw new Error(`Patch "${directoryName}" has no files list`)
  }
  for (const file of manifest.files) {
    if (typeof file.from !== 'string' || typeof file.to !== 'string') {
      throw new Error(`Patch "${directoryName}" has an invalid file entry`)
    }
  }
  manifest.remove ??= []
  if (!Array.isArray(manifest.remove) || manifest.remove.some((item) => typeof item !== 'string')) {
    throw new Error(`Patch "${directoryName}" has an invalid remove list`)
  }
  return manifest
}

async function applyPatch(directory, dist, manifest) {
  for (const file of manifest.files) {
    const source = inside(directory, file.from, 'source')
    const target = inside(dist, file.to, 'target')
    await mkdir(dirname(target), { recursive: true })
    await copyFile(source, target)
  }

  for (const item of manifest.remove) {
    await rm(inside(dist, item, 'remove'), { force: true })
  }
}

function inside(root, path, label) {
  const full = resolve(root, path)
  const offset = relative(root, full)
  if (!offset || offset.startsWith('..') || isAbsolute(offset)) {
    throw new Error(`Patch ${label} path escapes its directory: ${path}`)
  }
  return full
}
