import { readFileSync, readdirSync } from "node:fs"
import { resolve } from "node:path"
import { examplePath, guides, libraries } from "./routes.ts"
import { readInferences, type Inference } from "./inference.ts"
import { extractSymbols, workspace } from "./reference/extract.ts"
import { programs } from "./reference/programs.ts"

export type Category = "test" | "types" | "example" | "snippet" | "concept" | "guide" | "lesson"
const read = (file: string) => readFileSync(file, "utf8")

// Use the compiler for receivers, aliases and type-only imports as well as Frame.*.
// Each fenced program gets its own virtual module. A chapter pools the results
// across its blocks. The two translations are checked to have identical code.
export function scanUses(includeTests = false) {
  const sources = new Map<string, { category: Category; key: string; path: string }>()
  const files = new Map<string, string>()
  function add(category: Category, key: string, path: string, file: string, code: string) {
    sources.set(file, { category, key, path })
    files.set(file, code)
  }
  const virtual = () => resolve(workspace, "../scripts/foldy-example-" + sources.size + ".ts")
  for (const pkg of libraries) {
    for (const dir of includeTests ? ["examples", "test"] : ["examples"]) {
      const folder = resolve(workspace, pkg, dir)
      for (const name of readdirSync(folder, { recursive: true, encoding: "utf8" }).sort()) {
        if (!name.endsWith(".ts")) continue
        const category = dir === "examples" ? "example" : name.endsWith(".test.ts") ? "test" : name.endsWith(".types.ts") ? "types" : null
        if (!category) continue
        const key = "packages/" + pkg + "/" + dir + "/" + name
        const file = resolve(folder, name)
        const path = category === "example" ? examplePath(pkg, name.slice(0, -3)) : key
        add(category, key, path, file, read(file))
      }
    }
  }
  for (const guide of guides) {
    if (guide.section === "reference") continue
    const markdown = read(resolve(workspace, guide.source("en")))
    const category = guide.section === "learn" ? "lesson" : guide.section === "guides" ? "guide" : "concept"
    for (const [, code] of markdown.matchAll(/^\x60{3}ts\r?\n([^]*?)^\x60{3}/gm)) {
      add(category, guide.slug, guide.path, virtual(), code!)
    }
  }
  for (const { symbols, code } of programs) add("snippet", symbols[0]!, symbols[0]!, virtual(), code)
  const mentions = new Map<string, Set<string>>()
  // Type-check the teaching example without the suppression required by the
  // workspace build. Keep its references out of the documentation counts.
  const demo = resolve(workspace, "www/src/demos/inference.ts")
  files.set(demo, read(demo).replace(/^ *\/\/ @ts-expect-error .*\r?\n/m, ""))
  const inferences: Inference[] = []
  const inventory = extractSymbols({
    files,
    inspect(file, program, source) {
      if (file === demo) inferences.push(...readInferences(program, source))
    },
    use(file, name) {
      if (file === demo) return
      const { path } = sources.get(file)!
      if (!mentions.has(path)) mentions.set(path, new Set())
      mentions.get(path)!.add(name)
    },
  })
  return { inventory, sources, mentions, inferences }
}
