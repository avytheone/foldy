import { deepStrictEqual } from "node:assert"
import { inventory } from "../packages/www/src/docs/reference/catalog.ts"
import { programs } from "../packages/www/src/docs/reference/programs.ts"
import { execFileSync } from "node:child_process"
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { guides, libraries } from "../packages/www/src/docs/routes.ts"
import { gallery, result } from "../packages/www/src/demos/home/gallery.ts"
import { checkTranscript, transcriptCount } from "./example-results.ts"

const documents = [
  "README.md",
  ...libraries.map(pkg => `packages/${pkg}/README.md`),
  ...guides.map(guide => "packages/" + guide.source("en")),
]

// Test imports through package resolution as an application would. A type-only
// re-export can point at a function without exposing it in JavaScript.
async function checkImports(dir: string) {
  const exposures = inventory.flatMap(entry => [entry, ...entry.aliases])
  const lines: string[] = []
  let count = 0
  for (const [module, members] of Map.groupBy(exposures, e => e.module)) {
    const direct = members.filter(e => e.name === e.binding)
    const runtime: Record<string, unknown> = await import(module)
    const values = direct.filter(e => e.access === "value").map(e => e.name)
    deepStrictEqual(Object.keys(runtime).sort(), values.sort(), module + " runtime exports")
    for (const { name, access } of direct) {
      const alias = "Public" + count++
      const source = '{ ' + name + ' as ' + alias + ' } from "' + module + '"'
      if (access === "type") {
        lines.push("export type " + source)
      } else if (access === "typeof") {
        lines.push("import type " + source, "export type Query" + alias + " = typeof " + alias)
      } else {
        const paths = members.filter(e => e.binding === name && e.access === "value")
        lines.push("import " + source, ...paths.map(e => "void " + alias + e.name.slice(name.length)))
        const value = runtime[name]
        if (typeof value === "object" && value !== null) {
          const keys = paths.flatMap(e => {
            const [, key, nested] = e.name.split(".")
            return key && !nested ? [key] : []
          })
          deepStrictEqual(Object.keys(value).sort(), keys.sort(), module + " " + name)
        }
      }
    }
  }
  await writeFile(join(dir, "public-imports.ts"), lines.join("\n") + "\n")
  return count
}

async function runExamples() {
  let total = 0
  for (const pkg of libraries) {
    const folder = `packages/${pkg}/examples`
    for (const file of (await readdir(folder)).sort()) {
      if (!file.endsWith(".ts")) continue
      checkTranscript(pkg + "/" + file.slice(0, -3), run(join(folder, file)))
      total++
    }
  }
  return total
}

function run(path: string, expected?: unknown) {
  console.log("Running", path)
  const output = execFileSync("bun", [path], { stdio: ["ignore", "pipe", "inherit"], encoding: "utf8" })
  if (expected !== undefined) deepStrictEqual(JSON.parse(output), expected, "Unexpected output from " + path)
  return output
}

await mkdir(".cache", { recursive: true })
const dir = await mkdtemp(".cache/guides-")
try {
  const snippets: { path: string; expected?: unknown; transcript?: string }[] = []
  for (const document of documents) {
    const markdown = await readFile(document, "utf8")
    const translation = document.includes("/docs/")
      ? document.replace("/docs/", "/docs/ru/")
      : document.replace(/\.md$/, ".ru.md")
    const translated = await readFile(translation, "utf8")
    const blocks = (text: string) => Array.from(text.matchAll(
      /^```ts\r?\n([\s\S]*?)^```(?:\s*```json\r?\n([\s\S]*?)^```)?/gm,
    ), match => ({ source: match[1]!, expected: match[2] ? JSON.parse(match[2]) as unknown : undefined }))
    const code = blocks(markdown)
    const key = guides.find(g => "packages/" + g.source("en") === document)?.slug ??
      document.replace(/^packages\//, "").replace(/\.md$/, "")
    if (JSON.stringify(code) !== JSON.stringify(blocks(translated))) {
      throw new Error("TypeScript samples differ in " + translation)
    }
    for (const [index, { source, expected }] of code.entries()) {
      const file = document.replace(/\.md$/, "").replaceAll("/", "-") + "-" + (index + 1) + ".ts"
      const path = join(dir, file)
      await writeFile(path, source)
      snippets.push({ path, expected, transcript: key + "/" + (index + 1) })
    }
  }
  const markdownCount = snippets.length
  // Each input yields a different copyable program. Compile and execute
  // the exact final call for every position on each of the four tracks.
  for (const scene of gallery) {
    for (const value of scene.values) {
      const path = join(dir, "home-" + scene.key + "-" + value.input + ".ts")
      await writeFile(path, scene.code(value.input))
      snippets.push({ path, expected: result(value) })
    }
  }
  const homeCount = snippets.length - markdownCount
  for (const [index, program] of programs.entries()) {
    const path = join(dir, "api-" + index + "-" + program.symbols[0] + ".ts")
    await writeFile(path, program.code)
    snippets.push({ path, expected: program.expected })
    if (program.alternate) {
      const file = path.replace(/\.ts$/, "-" + program.alternate.style + ".ts")
      await writeFile(file, program.alternate.code)
      snippets.push({ path: file, expected: program.expected })
    }
  }
  const imports = await checkImports(dir)
  const config = join(dir, "tsconfig.json")
  await writeFile(config, JSON.stringify({
    extends: "../../tsconfig.json",
    include: ["*.ts"],
  }))
  execFileSync("tsc", ["--project", config], { stdio: "inherit" })
  console.log("Checked", imports, "direct imports against TypeScript and runtime exports.")
  for (const snippet of snippets) {
    const output = run(snippet.path, snippet.expected)
    if (snippet.expected === undefined && snippet.transcript) checkTranscript(snippet.transcript, output)
  }
  const total = await runExamples()
  const checked = snippets.filter(s => s.expected !== undefined).length
  const transcripts = transcriptCount()
  deepStrictEqual(checked + transcripts, snippets.length + total)
  console.log("Checked", markdownCount, "bilingual samples,", homeCount, "homepage programs,", programs.length, "API programs plus",
    programs.filter(p => p.alternate).length, "alternate call forms and", total,
    "repository examples.", checked, "exact JSON results and", transcripts, "terminal outputs.")
} finally {
  await rm(dir, { recursive: true, force: true })
}
