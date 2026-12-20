import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import changesets from "../.changeset/config.json" with { type: "json" }
import workspace from "../package.json" with { type: "json" }
import frame from "../packages/frame/package.json" with { type: "json" }

const { devDependencies } = workspace
const { version } = frame

const registry = "https://registry.npmjs.org/"
const published = process.argv[2] === "--registry"
assert.deepEqual(process.argv.slice(2), published ? ["--registry"] : [], "Usage: bun run check:release [--registry]")
const output = resolve("dist/release", version)
const packages = changesets.fixed.flat().map(name => ({
  name,
  slug: name.slice("@foldy/".length),
  archive: name.slice(1).replace("/", "-") + "-" + version + ".tgz",
}))
assert.deepEqual((await readdir(output)).sort(), packages.map(p => p.archive).sort(), "Unexpected release archive set")

// A clean npm project cannot accidentally resolve missing imports through the workspace.
const dir = await mkdtemp(join(tmpdir(), "foldy-consumer-"))
const read = (file: string) => readFile(join(dir, file), "utf8")
const run = (bin: string, ...args: string[]) => execFileSync(bin, args, { cwd: dir, stdio: "inherit" })
try {
  await writeFile(join(dir, "package.json"), JSON.stringify({ private: true, type: "module" }))
  run("npm", "install", "--ignore-scripts", "--no-audit", "--no-fund", "--strict-peer-deps", "--registry=" + registry,
    "effect@" + devDependencies.effect, "@types/node@" + devDependencies["@types/node"],
    "nodejs-polars@" + devDependencies["nodejs-polars"],
    ...packages.map(p => published ? p.name + "@" + version : join(output, p.archive)))
  const lock = JSON.parse(await read("package-lock.json"))
  const imports: string[] = []
  const examples = new Map<string, unknown>()
  for (const { name, slug, archive } of packages) {
    const path = "node_modules/" + name
    const integrity = createHash("sha512").update(await readFile(join(output, archive))).digest("base64")
    assert.equal(lock.packages[path].integrity, "sha512-" + integrity, archive)
    const pkg = JSON.parse(await read(path + "/package.json"))
    assert.equal(pkg.name, name)
    assert.equal(pkg.version, version)
    assert.equal(pkg.type, "module")
    assert.deepEqual(pkg.publishConfig, { access: "public", registry })
    for (const field of ["private", "devDependencies", "scripts"]) assert.ok(!(field in pkg), name + " " + field)
    assert.ok(!JSON.stringify(pkg).includes("workspace:"), name)
    const source = JSON.parse(await readFile("packages/" + slug + "/package.json", "utf8"))
    for (const field of ["dependencies", "peerDependencies"]) {
      const expected = Object.entries(source[field] ?? {}).map(([key, range]) =>
        [key, key.startsWith("@foldy/") ? version : range])
      assert.deepEqual(pkg[field] ?? {}, Object.fromEntries(expected), name + " " + field)
    }
    const keys = typeof source.exports === "string" ? ["."] : Object.keys(source.exports)
    assert.deepEqual(Object.keys(pkg.exports).sort(), keys.sort(), name)
    for (const key of keys) {
      const specifier = name + key.slice(1)
      imports.push(`import * as entry${imports.length} from "${specifier}"\nvoid entry${imports.length}`)
    }
    const readme = await read(path + "/README.md")
    const code = /^```ts\n([^]*?)^```$/m.exec(readme)?.[1]
    const json = /^```json\n([^]*?)^```$/m.exec(readme)?.[1]
    assert.ok(code && json, name + " needs a runnable README program and its JSON result")
    await writeFile(join(dir, slug + ".ts"), code)
    examples.set(slug, JSON.parse(json))
  }
  await writeFile(join(dir, "entries.ts"), imports.join("\n"))
  await writeFile(join(dir, "tsconfig.json"), JSON.stringify({
    include: ["*.ts"],
    compilerOptions: {
      target: "ES2022", module: "NodeNext", lib: ["ESNext", "DOM"], types: ["node"], strict: true,
      verbatimModuleSyntax: true, declaration: true, outDir: "build",
    },
  }))
  run(resolve("node_modules/.bin/tsc"), "--project", "tsconfig.json")
  for (const [runtime, file] of [["node", "build/entries.js"], ["bun", "entries.ts"]] as const) {
    run(runtime, file)
    for (const [slug, expected] of examples) {
      const result = execFileSync(runtime, [slug + ".ts"], { cwd: dir, encoding: "utf8" })
      assert.deepEqual(JSON.parse(result), expected, runtime + " " + slug)
      if (runtime === "node") {
        const compiled = execFileSync(runtime, ["build/" + slug + ".js"], { cwd: dir, encoding: "utf8" })
        assert.deepEqual(JSON.parse(compiled), expected, "compiled " + slug)
      }
    }
    console.log(`${runtime}: checked ${imports.length} exports and ${examples.size} README programs`)
  }
  console.log(`Verified Foldy ${version} from ${published ? registry : output} against all archive digests.`)
} finally {
  await rm(dir, { recursive: true, force: true })
}
