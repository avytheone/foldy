import { deepStrictEqual } from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"
import changesets from "../.changeset/config.json"

const packages = ["frame", "io", "polars", "quality", "stats", "forecast"]
const output = resolve("dist/npm")
await mkdir(output, { recursive: true })
const staging = await mkdtemp("dist/pack-")
const modules = join(staging, "node_modules/@foldy")

interface Manifest {
  name: string
  version: string
  types: string
  private: boolean
  exports: string | Record<string, string>
  peerDependencies?: Record<string, string>
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  scripts?: Record<string, string>
}

async function manifest(pkg: string): Promise<Manifest> {
  return JSON.parse(await readFile(`packages/${pkg}/package.json`, "utf8"))
}

const js = (file: string) => file.replace(/\.ts$/, ".js")
const types = (file: string) => file.replace(/\.ts$/, ".d.ts")

try {
  const inputs = await Promise.all(packages.map(manifest))
  const versions = new Map(inputs.map(input => [input.name, input.version]))
  deepStrictEqual(changesets.fixed.map(group => new Set(group)), [new Set(versions.keys())],
    "Changesets and pack:local must cover the same Foldy libraries")
  if (new Set(versions.values()).size !== 1) {
    throw new Error("Foldy libraries must share a version. Found " + inputs.map(pkg => pkg.name + "@" + pkg.version).join(", "))
  }
  execFileSync("tsc", ["--project", "tsconfig.build.json", "--outDir", modules], { stdio: "inherit" })
  for (const [i, input] of inputs.entries()) {
    const pkg = packages[i]!
    const dir = join(modules, pkg)
    const entries = typeof input.exports === "string" ? { ".": input.exports } : input.exports
    const { devDependencies, scripts, ...metadata } = input
    for (const dependencies of [metadata.dependencies, metadata.peerDependencies]) {
      if (!dependencies) continue
      for (const [name, range] of Object.entries(dependencies)) {
        const version = versions.get(name)
        if (!version && !range.startsWith("workspace:")) continue
        if (!version) throw new Error("Missing local dependency " + name)
        if (range !== "workspace:*") throw new Error(input.name + " must reference " + name + " via workspace:*")
        dependencies[name] = version
      }
    }
    // Local tarballs are installable but keep the workspace's private flag.
    const packed = {
      ...metadata,
      files: ["src", "LICENSE", "README.md", "README.ru.md", "docs/example.svg"],
      types: types(input.types),
      exports: Object.fromEntries(Object.entries(entries).map(([key, file]) =>
        [key, { types: types(file), import: js(file), default: js(file) }])),
    }
    await writeFile(join(dir, "package.json"), JSON.stringify(packed, null, 2) + "\n")
    await copyFile("LICENSE", join(dir, "LICENSE"))
    await mkdir(join(dir, "docs"), { recursive: true })
    for (const file of ["README.md", "README.ru.md", "docs/example.svg"]) {
      await copyFile(join("packages", pkg, file), join(dir, file))
    }
  }

  // An exported subclass must produce portable declarations. Exercise the
  // compiled package exports with Node resolution before writing any tarballs.
  await copyFile("packages/frame/test/public-api.types.ts", join(staging, "frame.ts"))
  await copyFile("packages/quality/test/public-api.types.ts", join(staging, "quality.ts"))
  for (const file of ["ordered-window", "filter-joins", "outer-reconciliation"]) {
    await copyFile(`packages/frame/examples/${file}.ts`, join(staging, file + ".ts"))
  }
  for (const file of ["catalog", "prices-at-sale"]) {
    await copyFile(`packages/quality/examples/${file}.ts`, join(staging, file + ".ts"))
  }
  await copyFile("packages/stats/test/public-api.types.ts", join(staging, "stats.ts"))
  await copyFile("packages/forecast/test/public-api.types.ts", join(staging, "forecast.ts"))
  await copyFile("packages/io/examples/parquet.ts", join(staging, "parquet.ts"))
  for (const file of ["sales", "booth-hours", "invitations", "release-profile", "what-if", "holdout", "offer-prices"]) {
    await copyFile(`packages/stats/examples/${file}.ts`, join(staging, file + ".ts"))
  }
  for (const file of ["relay", "week-11", "next-week", "backtest", "changes", "components"]) {
    await copyFile(`packages/forecast/examples/${file}.ts`, join(staging, file + ".ts"))
  }
  const config = join(staging, "tsconfig.json")
  await writeFile(config, JSON.stringify({
    extends: "../../tsconfig.json",
    include: ["*.ts"],
    compilerOptions: {
      module: "NodeNext", moduleResolution: "NodeNext",
      noEmit: false, declaration: true, emitDeclarationOnly: true, outDir: "types",
    },
  }))
  execFileSync("tsc", ["--project", config], { stdio: "inherit" })
  // Loading the root entry point also exposes adapter types to the compiler.
  // A standalone schema module must be able to name all its types on its own.
  await copyFile("packages/frame/test/selection-api.types.ts", join(staging, "selection.ts"))
  const selectionConfig = join(staging, "tsconfig.selection.json")
  await writeFile(selectionConfig, JSON.stringify({ extends: "./tsconfig.json", include: ["selection.ts"] }))
  execFileSync("tsc", ["--project", selectionConfig], { stdio: "inherit" })
  // Recheck the emitted consumer declarations. An import can resolve to a
  // package entry point even when the inferred member is not exported there.
  const declarations = join(staging, "tsconfig.declarations.json")
  await writeFile(declarations, JSON.stringify({
    extends: "./tsconfig.json", include: ["types/*.d.ts"], exclude: [],
    // Effect's RPC declarations reference globalThis.Transferable.
    compilerOptions: { noEmit: true, emitDeclarationOnly: false, skipLibCheck: false, lib: ["ESNext", "DOM"] },
  }))
  execFileSync("tsc", ["--project", declarations], { stdio: "inherit" })
  for (const pkg of packages) {
    execFileSync("npm", ["pack", "--ignore-scripts", "--loglevel=error", "--pack-destination", output], {
      cwd: join(modules, pkg), stdio: "inherit",
    })
  }
} finally {
  await rm(staging, { recursive: true, force: true })
}
