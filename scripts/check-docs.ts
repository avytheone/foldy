// Check artifacts a reader or coding agent can actually reach. Run after the
// static build. Source-level examples and the compiler inventory have separate checks.
import { deepStrictEqual, ok } from "node:assert/strict"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { resolve } from "node:path"
import { readmeFigures } from "./readme-art.ts"
import { gallery, result } from "../packages/www/src/demos/home/gallery.ts"
import { packages as homePackages, setup } from "../packages/www/src/docs/home.ts"
import { apiEntries } from "../packages/www/src/docs/api-symbols.ts"
import { diagnosticWords, symbolWords, topicWords } from "../packages/www/src/docs/discovery.ts"
import { diagnostics } from "../packages/www/src/docs/diagnostics.ts"
import { byName, propertyLinks, callable, importLine, inventory, mentions, references } from "../packages/www/src/docs/reference/catalog.ts"
import { entryPoints, type SymbolInfo } from "../packages/www/src/docs/reference/extract.ts"
import { programs, type Program } from "../packages/www/src/docs/reference/programs.ts"
import { settings } from "../packages/www/src/docs/reference/options.ts"
import { defaultText, notes } from "../packages/www/src/docs/reference/properties.ts"
import { modules } from "../packages/www/src/docs/reference/groups.ts"
import { base, guides, languages, libraries, markdownUrl, project, url, type Language } from "../packages/www/src/docs/routes.ts"
import { prepareSearch, type SearchEntry } from "../packages/www/src/docs/search.ts"

const dist = resolve("packages/www/dist")
const read = (file: string) => readFileSync(file, "utf8")
const built = (file: string) => read(resolve(dist, file))
const files = readdirSync(dist, { recursive: true, encoding: "utf8" }).filter(path => !path.startsWith("_astro/"))
const pages = new Map<string, Set<string>>()
const issues = new Set<string>()
let targets = 0
const check = (condition: unknown, message: string) => {
  if (!condition) issues.add(message)
}
const collected: [string, string][] = []
function add(source: string, href: string) {
  if (href && !/^(?:mailto:|data:)/.test(href)) collected.push([source, href.replace(/&(?:amp|#x0*26|#0*38);/gi, "&")])
}
const markdownLinks = (source: string, md: string) => {
  const text = md.replace(/^```[^]*?^```[ \t]*$/gm, "")
  check(!/<!-- (idea|interactive|course)/.test(text), source + " unrendered directive")
  for (const match of text.matchAll(/\]\(([^\s)]+)\)/g)) add(source, match[1]!)
}
const local = (path: string) => path.slice(base.length)
const toFile = (path: string) => local(path) + (path.endsWith("/") ? "index.html" : "")

for (const file of files) {
  if (!file.endsWith(".html")) continue
  const path = base + file.replace(/index\.html$/, "")
  const html = built(file).replace(/<script\b[^>]*>[^]*?<\/script>/g, "")
  const ids = new Set<string>()
  for (const [, id] of html.matchAll(/\sid="([^"]+)"/g)) {
    check(!ids.has(id!), path + " duplicate id " + id)
    ids.add(id!)
  }
  pages.set(path, ids)
  check(html.match(/<h1(?:\s|>)/g)?.length === 1 && ids.has("main"), path + " missing unique heading or main")
  for (const [, target] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) add(path, target!)
  for (const [, names] of html.matchAll(/\s(?:for|aria-controls|aria-labelledby|aria-describedby)="([^"]+)"/g)) {
    for (const id of names!.split(" ")) check(ids.has(id), path + " missing control or label " + id)
  }
  if (file === "404.html") continue
  const lang = path.startsWith(base + "ru/") ? "ru" : "en"
  const other = lang === "en" ? base + "ru/" + local(path) : base + path.slice((base + "ru/").length)
  const md = path === url(lang) ? markdownUrl(lang, "") : path.slice(0, -1) + ".md"
  check(html.includes('<html lang="' + lang + '"'), path + " document language")
  check(html.includes('type="text/markdown" href="' + md + '"'), path + " Markdown alternate")
  check(html.includes('href="' + other + '" hreflang='), path + " language switch")
  const text = built(local(md))
  check(text.startsWith("# ") && text.trim().length > 100, md + " empty or missing title")
  markdownLinks(md, text)
}
// Compare the text a reader can copy in either edition to the exact programs
// exercised by check:examples. Shiki wraps the code in text-only spans and wbr.
const codeText = (html: string) => html.match(/<pre\b[^>]*><code>([^]*?)<\/code>/)?.[1]
  ?.replace(/<[^>]+>/g, "").replaceAll("&lt;", "<").replaceAll("&gt;", ">")
  .replaceAll("&#x3C;", "<").replaceAll("&#x3E;", ">").replaceAll("&amp;", "&")
for (const lang of languages) {
  const home = built(toFile(url(lang)))
  const md = built(local(markdownUrl(lang, "")))
  check(built("llms.txt").includes(project.origin + markdownUrl(lang, "")), lang + " missing homepage from llms.txt")
  check(md.includes(setup) && codeText(home.split('id="run"')[1] ?? "") === setup, lang + " setup commands")
  check(home.includes(project.stability[lang]) && md.includes(project.stability[lang]), lang + " preview status")
  const install = "npm install --save-exact effect@4.2.1 @foldy/frame@" + project.version
  check(setup.includes(install) && built("llms.txt").includes(install), "npm install and version")
  check(built("llms.txt").includes(project.stability.en), "llms.txt preview status")
  for (const scene of gallery) {
    const code = scene.code(scene.initial)
    const expected = JSON.stringify(result(scene.start))
    const part = home.split('id="code-' + scene.key + '"')[1]?.split("</article>")[0] ?? ""
    const name = lang + "/" + scene.key
    check(codeText(part) === code, name + " HTML program")
    check(part.includes('<output for="parameter-' + scene.key + '">' + expected + "</output>"), name + " displayed result")
    check(part.includes(url(lang, byName.get(scene.api)!.path)), name + " API link")
    check(md.includes("```ts\n" + code + "\n```\n\n```json\n" + expected + "\n```"), name + " Markdown program and result")
  }
  for (const { pkg, example } of homePackages) {
    check(home.includes(url(lang, "docs/reference") + "#" + pkg), lang + " package link " + pkg)
    check(md.includes(markdownUrl(lang, "docs/examples/" + example)), lang + " package example " + pkg)
  }
}
for (const [file, width, height] of [["foldy.png", 1200, 630], ["foldy-gallery.png", 1600, 330], ["foldy-compact.png", 800, 640]] as const) {
  const bytes = readFileSync(resolve(dist, file))
  check(bytes.readUInt32BE(16) === width && bytes.readUInt32BE(20) === height, "Unexpected artwork size " + file)
  check(bytes.equals(readFileSync(resolve("packages/www/public", file))), "Stale artwork " + file)
}
const figures = readmeFigures()
deepStrictEqual(Object.keys(figures).sort(), [...libraries].sort())
for (const [pkg, svg] of Object.entries(figures)) {
  check(read("packages/" + pkg + "/docs/example.svg") === svg, pkg + " has stale README artwork. Run bun scripts/readme-art.ts")
}
// Optional migration guard. Compare built HTML instead of guessing linkable
// headings from the Markdown or the navigation tree.
const previous = process.env.FOLDY_PREVIOUS_DIST
if (previous) {
  let routes = 0, anchors = 0
  for (const file of readdirSync(previous, { recursive: true, encoding: "utf8" })) {
    if (!file.endsWith(".html")) continue
    const path = base + file.replace(/index\.html$/, "")
    const before = read(resolve(previous, file)).replace(/<script\b[^>]*>[^]*?<\/script>/g, "")
    const ids = pages.get(path)
    check(ids, "Removed route " + path)
    routes++
    for (const [, id] of before.matchAll(/\sid="([^"]+)"/g)) {
      check(ids?.has(id!), "Removed fragment " + path + "#" + id)
      anchors++
    }
  }
  check(routes > 0, "Empty previous build")
  console.log(routes, "previous pages and", anchors, "previous anchors checked.")
}

const sitemap = Array.from(built("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g), m => m[1])
deepStrictEqual(sitemap.sort(), [...pages.keys()].filter(p => !p.endsWith(".html")).map(p => project.origin + p).sort(), "sitemap")
const mdCount = files.filter(p => p.endsWith(".md")).length
check(mdCount === sitemap.length, "Orphan Markdown pages")
markdownLinks(base + "llms.txt", built("llms.txt"))

const index = JSON.parse(built("api/index.json")) as {
  symbols: (Pick<SymbolInfo, "module" | "name" | "access" | "binding" | "aliases" | "kind"> &
    { url: string; markdown: string; ru: string })[]
}
const machine = JSON.parse(built("api/signatures.json")) as {
  symbols: (Omit<SymbolInfo, "signatures" | "path" | "line"> & {
    signatures: (SymbolInfo["signatures"][number] & { callable: boolean })[]
    example: string; markdown: string; guide: string; import: string
  })[]
  examples: Record<string, Program>
}
const unique = (values: string[]) => [...new Set(values)].sort()
const symbols = inventory.map(e => e.name).sort()
for (const name of Object.keys(symbolWords)) check(byName.has(name), "Unknown keyword target " + name)
for (const slug of Object.keys(topicWords)) check(guides.some(g => g.slug === slug), "Unknown chapter keywords " + slug)
const directory = modules.flatMap(m => m.groups.flatMap(g => g.names.map(r => r.name))).sort()
deepStrictEqual(directory, symbols, "Symbol directory")
deepStrictEqual(machine.symbols.map(s => s.name).sort(), symbols, "Machine contracts")
deepStrictEqual(index.symbols.map(s => s.name).sort(), symbols, "Machine index")
deepStrictEqual(machine.examples, Object.fromEntries(programs.map(p => [p.symbols[0], p])), "Runnable program drift")
const exposures = inventory.flatMap(s => [s, ...s.aliases])
const imports = new Set(exposures.filter(s => s.name === s.binding).map(s => s.module + ":" + s.name))
const packages = readdirSync("packages").filter(dir => {
  const path = resolve("packages", dir, "package.json")
  return existsSync(path) && JSON.parse(read(path)).exports
})
deepStrictEqual(packages.sort(), [...libraries].sort(), "Libraries with public exports")
deepStrictEqual(unique(exposures.map(s => s.module)), entryPoints().map(p => p.module).sort(), "Module inventory")
for (const symbol of exposures) check(imports.has(symbol.module + ":" + symbol.binding), "Unknown import " + importLine(symbol))
for (const { module, name, access, binding, aliases, path, source, line, kind, signatures, declaration, fields, helpers, types } of inventory) {
  const entry = byName.get(name)!
  const indexRow = index.symbols.find(s => s.name === name)!
  deepStrictEqual(indexRow, {
    module, name, access, binding, aliases, kind, url: url("en", path), markdown: markdownUrl("en", path), ru: markdownUrl("ru", path),
  }, name + " index")
  const current = machine.symbols.find(s => s.name === name)!
  const allowed = callable(entry)
  deepStrictEqual(Object.keys(notes[name] ?? {}).sort(), fields.map(f => f.name).sort(), name + " public field coverage")
  for (const [field, info] of Object.entries(notes[name] ?? {})) {
    check(info.text.en?.trim() && info.text.ru?.trim(), name + "." + field + " needs both languages")
  }
  if (name.endsWith("Options") || settings[name]) {
    const options = settings[name] ?? {}
    deepStrictEqual(Object.keys(options).sort(), fields.map(f => f.name).sort(), name + " option coverage")
    for (const field of fields) {
      const key = name + "." + field.name
      const info = options[field.name]!
      check(info.text.en?.trim() && info.text.ru?.trim(), key + " missing option help")
      check(field.optional || info.defaultValue === undefined, key + " required setting with default")
    }
  }
  deepStrictEqual(Reflect.get(current, "propertyNotes"), notes[name], name + " notes")
  for (const key of ["summary", "resultType", "forms", "related"] as const) {
    deepStrictEqual(Reflect.get(current, key), entry.contract[key], name + " " + key)
  }
  if (kind === "class" && read("packages/" + source).split("\n")[line - 1]?.includes("Data.TaggedError")) {
    const field = (key: string) => current.fields.find(f => f.name === key)
    check(field("_tag")?.type === JSON.stringify(name.split(".").at(-1)), name + " missing literal tag")
    check(field("message")?.type === "string", name + " missing message")
    if (signatures.some(s => s.signature.includes("cause"))) {
      check(field("cause")?.type === "unknown", name + " missing error cause")
    }
  }
  deepStrictEqual(current.signatures, signatures.map(s => ({ ...s, callable: allowed.includes(s) })), name + " signatures")
  for (const [key, value] of Object.entries({ fields, declaration, helpers, types, aliases, import: importLine(entry) })) {
    deepStrictEqual(Reflect.get(current, key), value, name + " " + key)
  }
  check(current.example === entry.program.symbols[0] && machine.examples[current.example]?.symbols.includes(name), name + " program")
  check(current.source.endsWith("/packages/" + source + "#L" + line) && !!read("packages/" + source).split("\n")[line - 1]?.trim(), name + " source")
  add("api/index.json", indexRow.url)
  add("api/index.json", indexRow.markdown)
  add("api/index.json", indexRow.ru)
  add("api/signatures.json", current.guide)
  check(mentions.get(current.example)?.has(name), name + " is not used in example " + current.example)
  const code = entry.program.code
  const alternate = name === current.example && entry.program.alternate
  const supportsBoth = entry.kind === "function" && [ "Frame", "Forecast", "Quality", "Stats" ].some(n => name.startsWith(n + ".")) &&
    !!entry.contract.forms?.match(/\bpipe\(/) && !["Frame.Filter", "Frame.indexBy"].includes(name)
  check(!!alternate === supportsBoth, name + " unpaired call forms")
  for (const lang of languages) {
    const md = built(local(markdownUrl(lang, path)))
    const html = built(toFile(url(lang, path)))
    if (alternate) {
      check(md.includes(alternate.code) && alternate.code !== code, lang + " missing alternative " + name)
      check(html.includes('id="direct-code"') && html.includes('id="piped-code"'), lang + " call selector " + name)
    }
    check(md.includes(entry.contract.summary[lang]) && md.includes(code) && md.includes(JSON.stringify(entry.program.expected)),
      lang + " stale or incomplete contract " + name)
    for (const [key, info] of Object.entries(notes[name] ?? {})) {
      check(md.includes(info.text[lang]) && md.includes(defaultText(info, lang === "en")), lang + " missing text for " + name + "." + key)
    }
    check(md.includes(importLine(entry)) && allowed.every(s => md.includes(s.signature)), lang + " incomplete signatures " + name)
    check(allowed.every((_, i) => html.includes('id="overload-' + (i + 1) + '"')), lang + " overload anchors " + name)
    check(html.includes('id="example"') && html.includes('id="signature"') && html.includes(current.source), lang + " incomplete symbol " + name)
    check(!md.includes("node_modules/") && !md.includes("/home/"), lang + " private paths in " + name)
  }
}

function pagesOfExamples(lang: Language) {
  const prefix = url(lang, "docs/examples")
  return [...pages.keys()].filter(href => href.startsWith(prefix) && href !== prefix).length
}

function searchChecks(lang: Language) {
  // A working link can still point to the wrong symbol. These names occur
  // as local variables, properties and string literals in ordinary guides.
  const contains = (slug: string, href: string, label: string, fragment = "") =>
    built(toFile(url(lang, "docs/" + slug))).includes('href="' + url(lang, "docs/reference/" + href) + fragment + '"><code>' + label + '</code>')
  for (const [slug, target, label] of [
    ["type-inference", "frame/adapter/Output", "Output"],
    ["type-inference", "stats/adapter/result", "result"],
    ["aggregation", "stats/adapter/sum", "sum"],
    ["polars", "stats/adapter/sum", "sum"],
    ["proportions", "stats/adapter/column", "column"],
    ["reference/stats/Stats.chiSquareTest", "stats/adapter/column", "column"],
    ["reference/stats/SampleOptions", "stats/adapter/fail", "fail"],
  ] as const) check(!contains(slug, target, label), lang + " unrelated adapter link " + slug + " → " + label)
  check(contains("adapters", "frame/adapter/Output", "Output"), lang + " missing adapter Output")
  check(contains("aggregation", "frame/Frame.sum", "Frame.sum"), lang + " missing aggregate link")
  check(contains("stats", "stats/StatsError", "StatsError.column", "#member-column"), lang + " missing column help")
  const entries = JSON.parse(built("search/" + lang + ".json")) as SearchEntry[]
  const search = prepareSearch(entries)
  for (const entry of entries) add("search/" + lang + ".json", entry.href)
  const rows = diagnostics(read("packages/" + guides.find(g => g.slug === "troubleshooting")!.source(lang)))
  check(rows.length === new Set(rows.map(r => r.id)).size, "Duplicate failure codes")
  for (const row of rows) {
    const name = row.id.replace(/^Frame\./, "")
    const expected = url(lang, "docs/troubleshooting") + "#" + row.id
    const hits = search(name, true)
    check(hits.some(e => e.href === expected), lang + " missing diagnostic " + name)
    if (row.id.includes("-")) check(hits[0]?.href === expected, lang + " rule rank " + name)
  }
  for (const ref of references) {
    check(search(ref.name, false)[0]?.href === url(lang, ref.path), lang + " inaccurate lookup " + ref.name)
  }
  for (const [query, { ref, key }] of propertyLinks) {
    const target = url(lang, ref.path) + "#member-" + key
    check(search(query, true)[0]?.href === target, lang + " field lookup " + query)
    add("search/" + lang + ".json", target)
  }
  for (const [query, want] of Object.entries({
    "что означает pValue": "reference/stats/TestResult#member-pValue",
    "what does bias mean": "reference/forecast/Accuracy#member-bias",
    rSquared: "reference/stats/OlsFit#member-rSquared", MASE: "reference/forecast/Accuracy#member-mase",
    maxRows: "reference/frame/Frame.CollectOptions#member-maxRows",
    "Why Foldy?": "why-foldy", "зачем нужен Foldy": "why-foldy",
    "как запустить?": "start", "how to install Foldy": "start",
    "как прочитать csv": "csv", "how do I read a CSV file?": "csv",
    "два CSV": "csv-report", "CSV join": "csv-report",
    "ошибка схемы": "troubleshooting#RecordError.schema", "пустой файл csv": "csv", "empty string": "csv",
    "data quality": "quality", "контроль качества": "quality", "качество данных": "quality",
    "Quality.profile": "reference/quality/Quality.profile", "Text.trim": "reference/frame/Text.trim",
    "full outer join": "outer-reconciliation", "полное соединение": "outer-reconciliation",
    "as-of join": "prices-at-sale", "цена на момент продажи": "prices-at-sale",
    "w.forwardFill": "reference/frame/adapter/LagWindow#member-forwardFill",
    "w.backwardFill": "reference/frame/adapter/LagWindow#member-backwardFill",
    "w.lead": "reference/frame/adapter/LagWindow#member-lead",
    "w.rowNumber": "reference/frame/adapter/LagWindow#member-rowNumber",
    "точность прогноза": "evaluate-forecast", serialize: "fit-and-save",
    "деление на ноль": "troubleshooting#division-by-zero", "join duplicates": "troubleshooting#duplicate-join-key",
    "test normality": "reference/stats/Stats.jarqueBera", "sort nulls": "reference/frame/Frame.orderBy",
    "difference between collect and stream": "streams-and-snapshots", "TS2339": "type-inference",
    "как обучить модель": "fit-and-save", "как проверить данные": "validate-input",
    Installation: "start", NA: "missing-values", "missing CSV": "csv", to_csv: "destinations",
    "среднее по группам": "group-report", "StatsError.InvalidObservation": "troubleshooting#StatsError.InvalidObservation",
    "пропуски csv": "csv", "csv to parquet": lang === "en" ? "parquet#convert-a-small-csv-to-parquet" : "parquet", "ошибка кодировки": "troubleshooting#RecordError.encoding",
    "файл существует": "reference/frame/Frame.TargetExists", "RecordError.schema": "troubleshooting#RecordError.schema",
  })) {
    const [path, hash] = want.split("#")
    const expected = url(lang, "docs/" + path) + (hash ? "#" + hash : "")
    check(search(query, false)[0]?.href === expected, lang + " lookup " + query)
  }
  for (const query of ["почему pValue равен null", "why is pValue null"]) {
    const matches = search(query, false).slice(0, 2).map(s => s.title).sort()
    deepStrictEqual(matches, ["Coefficient.pValue", "LagDiagnostic.pValue"], lang + " nullable fields")
  }
  for (const [term, target] of Object.entries({
    "semi join": "Frame.join", "anti join": "Frame.join", "без пары": "Frame.join",
    merge: "Frame.join", "left join": "Frame.join", "фильтрация": "Frame.where", "frame.collect()": "Frame.collect",
    "moving average": "Forecast.MovingAverage", "скользящее среднее": "Forecast.MovingAverage",
    SMA: "Forecast.MovingAverage", "окно обучения": "BacktestOptions",
  })) {
    check(search(term, true)[0]?.title === target, lang + " API lookup " + term)
  }
  for (const guide of guides.filter(g => g.section === "reference")) {
    const source = read("packages/" + guide.source(lang))
    const path = url(lang, guide.path)
    const html = built(toFile(path))
    for (const { title, href } of apiEntries(source, path, "")) {
      add(path, href)
      const target = byName.get(title)
      if (target) check(html.includes('href="' + url(lang, target.path) + '"'), lang + " legacy table link " + title)
    }
  }
  const cookbook = built(toFile(url(lang, "docs/examples")))
  check(cookbook.match(/ data-symbols=/g)?.length === programs.length, lang + " example catalog")
  for (const id of Object.keys(diagnosticWords)) check(rows.some(r => r.id === id), "Unknown diagnostic " + id)
  const guidePrograms = guides.filter(g => g.section === "guides").flatMap(g =>
    read("packages/" + g.source(lang)).match(/^\x60{3}ts$/gm) ?? [])
  check(cookbook.match(/ data-terms=/g)?.length === programs.length + guidePrograms.length +
    pagesOfExamples(lang), lang + " worked examples")
  return { entries: entries.length, diagnostics: rows.map(r => r.id) }
}
const [en, ru] = languages.map(searchChecks)
deepStrictEqual(en?.diagnostics, ru?.diagnostics, "Diagnostic translations")
// Check the public unions, independently of the Markdown tables. DataViolation.rule
// is open-ended, so also inspect literal rules emitted by the bundled executors.
const tags = (text: string) => Array.from(text.matchAll(/"([\w-]+)"/g), m => m[1]!)
const expectedCodes = [
  ...Object.values(byName.get("Frame.Failure")!.types).filter(name => name !== "Frame.DataViolation"),
  byName.get("QualityRejected")!.name,
  ...tags(byName.get("StatsErrorReason")!.declaration).map(reason => "StatsError." + reason),
]
for (const name of ["RecordError", "SourceError", "WriteError"]) {
  const field = byName.get(name)!.fields.find(f => f.name === (name === "RecordError" ? "reason" : "operation"))!
  expectedCodes.push(...tags(field.type).map(value => name + "." + value))
}
for (const pkg of libraries) {
  const folder = "packages/" + pkg + "/src/"
  for (const file of readdirSync(folder, { recursive: true, encoding: "utf8" })) {
    if (!file.endsWith(".ts")) continue
    const source = read(folder + file)
    for (const [, code] of source.matchAll(/new (?:Frame\.)?DataViolation\(\{\s*rule:\s*"([\w-]+)"/g)) expectedCodes.push(code!)
  }
}
deepStrictEqual(en?.diagnostics.slice().sort(), unique(expectedCodes), "Check the failure guide against the public unions and executor rules")
for (const [from, dest] of collected) {
  const link = new URL(dest, project.origin + (from.startsWith("/") ? from : base + from))
  if (link.origin !== project.origin) continue
  targets++
  const path = decodeURIComponent(link.pathname)
  if (!path.startsWith(base) || !(pages.has(path) || existsSync(resolve(dist, toFile(path))))) {
    issues.add(from + " → " + dest)
  } else if (link.hash && !pages.get(path)?.has(decodeURIComponent(link.hash.slice(1)))) {
    issues.add(from + " missing anchor → " + dest)
  }
}
console.log(pages.size, "HTML files,", mdCount, "Markdown pages,", targets, "local links,",
  en?.entries, "/", ru?.entries, "search entries,", en?.diagnostics.length, "diagnostics per language.")
console.log(imports.size, "direct exports,", exposures.length, "public paths,", inventory.length,
  "canonical symbols,", propertyLinks.size, "property names and aliases,", programs.length, "checked program associations.")
check(!propertyLinks.has("Frame.Materialized.materialized"), "Snapshot brand must remain private")
const fieldCount = references.reduce((total, entry) => total + entry.fields.length, 0)
console.log(fieldCount, "explained public properties and methods, including inherited fields.")
const options = Object.values(settings).flatMap(group => Object.values(group))
console.log(Object.keys(settings).length, "settings types,", options.length, "field explanations,",
  options.filter(o => o.defaultValue !== undefined).length, "literal defaults.")
if (issues.size) console.error([...issues].slice(0, 60).join("\n"))
ok(!issues.size, issues.size + " documentation defects")
