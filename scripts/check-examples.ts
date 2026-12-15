import { execFileSync } from "node:child_process"
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { guides } from "../packages/www/src/docs/routes.ts"

const libraries = [...new Set(guides.map(guide => guide.pkg))]
const documents = [
  "README.md",
  ...libraries.map(pkg => `packages/${pkg}/README.md`),
  ...guides.map(guide => "packages/" + guide.source("en")),
]

async function runExamples() {
  let total = 0
  for (const pkg of libraries) {
    const folder = `packages/${pkg}/examples`
    for (const file of (await readdir(folder)).sort()) {
      if (!file.endsWith(".ts")) continue
      run(join(folder, file))
      total++
    }
  }
  return total
}

function run(path: string) {
  console.log("Running", path)
  execFileSync("bun", [path], { stdio: ["ignore", "ignore", "inherit"] })
}

await mkdir(".cache", { recursive: true })
const dir = await mkdtemp(".cache/guides-")
try {
  const snippets = []
  for (const document of documents) {
    const markdown = await readFile(document, "utf8")
    const translation = document.includes("/docs/")
      ? document.replace("/docs/", "/docs/ru/")
      : document.replace(/\.md$/, ".ru.md")
    const translated = await readFile(translation, "utf8")
    const blocks = (text: string) => Array.from(text.matchAll(/^```ts\r?\n([\s\S]*?)^```/gm), match => match[1]!)
    const code = blocks(markdown)
    if (JSON.stringify(code) !== JSON.stringify(blocks(translated))) {
      throw new Error("TypeScript samples differ in " + translation)
    }
    for (const [index, source] of code.entries()) {
      const file = document.replace(/\.md$/, "").replaceAll("/", "-") + "-" + (index + 1) + ".ts"
      const path = join(dir, file)
      await writeFile(path, source)
      snippets.push(path)
    }
  }
  const config = join(dir, "tsconfig.json")
  await writeFile(config, JSON.stringify({
    extends: "../../tsconfig.json",
    include: ["*.ts"],
  }))
  execFileSync("tsc", ["--project", config], { stdio: "inherit" })
  for (const snippet of snippets) run(snippet)
  const total = await runExamples()
  console.log(`Checked ${snippets.length} bilingual TypeScript samples and ran ${total} examples.`)
} finally {
  await rm(dir, { recursive: true, force: true })
}
