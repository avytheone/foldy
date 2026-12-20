import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { copyFile, glob, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { delimiter, dirname, join, resolve } from "node:path"

// Exercise the real version command on copies. Never consume a contributor's changesets.
const dir = await mkdtemp(join(tmpdir(), "foldy-versions-"))
const env = { ...process.env, PATH: resolve("node_modules/.bin") + delimiter + process.env.PATH }
const run = (...args: string[]) => execFileSync("bun", args, { cwd: dir, env, stdio: "pipe" })
const read = (file: string) => readFile(join(dir, file), "utf8")
try {
  await mkdir(join(dir, ".changeset"))
  for (const file of ["package.json", "bun.lock", ".changeset/config.json"]) {
    await copyFile(file, join(dir, file))
  }
  const packages = []
  const versions = new Set<string>()
  for await (const file of glob("packages/*/package.json")) {
    const manifest: { name: string; version: string } = JSON.parse(await readFile(file, "utf8"))
    const library = manifest.name !== "@foldy/www"
    if (library) versions.add(manifest.version)
    packages.push({ file, manifest, library })
    await mkdir(join(dir, dirname(file)), { recursive: true })
    const seed = library ? { ...manifest, version: "0.0.0" } : manifest
    await writeFile(join(dir, file), JSON.stringify(seed, null, 2))
  }
  assert.equal(versions.size, 1, "The Foldy libraries must share one version")

  for (const [pkg, bump, version] of [
    ["forecast", "patch", "0.0.1"], ["frame", "minor", "0.1.0"],
    ["quality", "patch", "0.1.1"], ["io", "minor", "0.2.0"],
  ] as const) {
    await writeFile(join(dir, ".changeset/check.md"), `---\n"@foldy/${pkg}": ${bump}\n---\n\nCheck the shared version.\n`)
    run("run", "release:version")
    for (const { file, manifest, library } of packages) {
      assert.deepEqual(JSON.parse(await read(file)), library ? { ...manifest, version } : manifest, file)
      assert.deepEqual(await readdir(join(dir, dirname(file))), ["package.json"], file)
    }
    assert.equal(await read("package.json"), await readFile("package.json", "utf8"))
    assert.deepEqual(await readdir(join(dir, ".changeset")), ["config.json"])
    const lock = await read("bun.lock")
    run("install", "--offline", "--lockfile-only")
    assert.equal(await read("bun.lock"), lock, "The version command left bun.lock out of date")
  }
  console.log("Verified the first release and subsequent patch and minor bumps in a temporary workspace.")
} finally {
  await rm(dir, { recursive: true, force: true })
}
