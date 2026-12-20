import assert from "node:assert/strict"
import { access, readdir, readFile } from "node:fs/promises"
import test from "node:test"
import { createMarkdownProcessor } from "@astrojs/markdown-remark"
import { remarkWorkspaceLinks } from "../src/docs/remark-workspace-links.ts"
import { Frame, Num, Text, Time } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import * as io from "@foldy/io"
import * as files from "@foldy/io/files"
import { NodeFiles } from "@foldy/io/node"
import { Polars } from "@foldy/polars"
import * as quality from "@foldy/quality"
import * as stats from "@foldy/stats"
import * as forecast from "@foldy/forecast"
import { apiEntries } from "../src/docs/api-symbols.ts"
import { references } from "../src/docs/reference/catalog.ts"
import { modules } from "../src/docs/reference/groups.ts"
import { explanations } from "../src/docs/ideas.ts"
import { lesson } from "../src/docs/lessons.ts"
import { rowLessons } from "../src/docs/rows.ts"
import { statsLessons } from "../src/docs/statistics.ts"
import { forecastLessons } from "../src/docs/forecasting.ts"
import { base, directories, sections, examplePath, guides, languages, libraries, project, url } from "../src/docs/routes.ts"

// Markdown HTML escapes the separator in ?pkg=...&format=repo. Decode it
// before parsing so the # in a numeric character reference is not a fragment.
const htmlUrl = (href: string, from?: string | URL) =>
  new URL(href.replace(/&(?:amp|#x0*26|#0*38);/gi, "&"), from)
const packages = new URL("../../", import.meta.url)
const sources = guides.flatMap(guide => languages.map(lang => ({ ...guide, lang, file: guide.source(lang) })))

test("every Markdown guide has a unique route and a translation", async () => {
  const files: string[] = []
  for (const pkg of libraries) {
    const dir = pkg + "/docs/"
    for (const file of await readdir(new URL(dir, packages), { recursive: true })) {
      if (file.endsWith(".md")) files.push(dir + file)
    }
  }
  assert.deepEqual(sources.map(page => page.file).sort(), files.sort())
  assert.equal(new Set(sources.map(page => url(page.lang, page.path))).size, files.length)
  assert.equal(url("en"), base)
  assert.equal(url("ru"), base + "ru/")
  assert.equal(url("ru", "docs/start"), base + "ru/docs/start/")
})

test("both translations keep the same section structure, demos and code", async () => {
  for (const guide of guides) {
    const [en, ru] = await Promise.all(languages.map(lang => readFile(new URL(guide.source(lang), packages), "utf8")))
    assert.ok(en && ru)
    assert.doesNotMatch(en, /[а-яё]/i, guide.slug)
    assert.match(ru, /[а-яё]/i, guide.slug)
    const structure = (doc: string) => doc.match(/^#+ |<!-- (?:interactive(?::[a-z-]+)?|idea:[a-z-]+) -->|```[^]*?```/gm)
    assert.deepEqual(structure(en), structure(ru), guide.slug)
    assert.equal(en.match(/^# /gm)?.length, 1, guide.slug)
  }
})

test("concepts have a single home, a readable introduction and localized alternatives", async () => {
  const keys = [rowLessons, statsLessons, forecastLessons].flatMap(items => Object.keys(items))
  assert.equal(new Set(keys).size, keys.length)
  for (const lang of languages) {
    const used: string[] = []
    for (const guide of guides) {
      if (guide.slug === "side-b") continue
      const source = await readFile(new URL(guide.source(lang), packages), "utf8")
      if (guide.section === "reference") continue
      const items = explanations(source)
      if (guide.part) assert.ok(items.length, guide.slug)
      for (const { key, text } of items) {
        used.push(key)
        const { title, prompt, options } = lesson(key)
        assert.doesNotMatch(text, /<!--|\*\*|\]\(/, key)
        assert.equal(new Set(options.map(item => item.label[lang])).size, options.length, key)
        const parts = [text, title[lang], prompt[lang], ...options.flatMap(({ label, answer, note }) =>
          [label[lang], answer[lang], note[lang]])]
        assert.ok(parts.every(part => part.trim()), key)
        assert.doesNotMatch(parts.join(" "), /Side B|Relay|Orbit|Dunes|пластинк/, key)
        if (lang === "en") assert.doesNotMatch(parts.join(" "), /[а-яё]/i, key)
        else assert.match(prompt[lang], /[а-яё]/i, key)
      }
    }
    assert.deepEqual(used.sort(), keys.sort())
  }
})

test("the references index public package members once in both languages", async () => {
  const renderer = await createMarkdownProcessor({ remarkPlugins: [remarkWorkspaceLinks], syntaxHighlight: false })
  const members = Object.entries({ Frame, Num, Text, Time, Selection, ...io, ...files, NodeFiles, Polars, ...quality, ...stats, ...forecast }).flatMap(([name, value]) =>
    typeof value === "object" ? Object.keys(value).map(key => name + "." + key) : [name],
  )
  const methods = Object.getOwnPropertyNames(Object.getPrototypeOf(Frame.literal(1)))
    .filter(key => key !== "constructor").map(key => "expr." + key)
  const required = [...members, ...methods, "FileWriter.layer", "FileWriter.sink", "Frame.Executor.make", "Frame.Executor.of",
    "Frame.Field", "Frame.FieldSelection", "Frame.FieldUpdate", "field.name", "field.read", "field.lens",
    "field.over", "field.when", "selection.over", "Selection", "Offer.optic", "condition.select",
    "Sales.fit", "Sales.predict", "Sales.Current", "Sales.Fitted", "model.predict", "Profile.project", "model.project",
    "Demand.fit", "Demand.predict", "Demand.total", "Demand.backtest", "Demand.Current", "Demand.Fitted", "model.total",
    "Atom.runtime", "Atom.withReactivity", "Reactivity.mutation", "Reactivity.query"]
  const translations: string[][] = []
  for (const lang of languages) {
    const index = new Map<string, string>()
    for (const guide of guides.filter(guide => guide.section === "reference")) {
      const fileURL = new URL(guide.source(lang), packages)
      const source = await readFile(fileURL, "utf8")
      const { code } = await renderer.render(source, { fileURL })
      const entries = apiEntries(source, url(lang, guide.path), guide.slug)
      for (const { title, href } of entries) {
        assert.ok(!index.has(title), "Duplicate symbol " + title)
        assert.equal(code.split('id="' + title + '"').length, 2, href)
        assert.ok(code.includes('href="#' + title + '"'), href)
        index.set(title, guide.slug)
      }
    }
    assert.deepEqual(required.filter(name => !index.has(name)), [], lang)
    translations.push([...index].map(([title, slug]) => slug + "#" + title))
  }
  assert.deepEqual(translations[0], translations[1])
})

test("the setup guide and READMEs agree with the site on package versions", async () => {
  for (const lang of languages) {
    const readme = lang === "en" ? "README.md" : "README.ru.md"
    const files = [
      "../" + readme,
      lang === "en" ? "../CONTRIBUTING.md" : "../CONTRIBUTING.ru.md",
      ...libraries.map(pkg => pkg + "/" + readme),
      guides.find(guide => guide.slug === "start")!.source(lang),
    ]
    for (const file of files) {
      const source = await readFile(new URL(file, packages), "utf8")
      assert.ok(source.replaceAll("`", "").includes(project.release[lang]), file)
    }
  }
})

test("each install command pins the matching release and the packages imported by the README", async () => {
  for (const lang of languages) {
    const readme = lang === "en" ? "README.md" : "README.ru.md"
    const root = await readFile(new URL("../" + readme, packages), "utf8")
    const notes = "../releases/" + project.version + (lang === "en" ? ".md" : ".ru.md")
    const preview = project.stability[lang]
    assert.ok((await readFile(new URL(notes, packages), "utf8")).includes(preview))
    for (const pkg of libraries) {
      const file = new URL(pkg + "/" + readme, packages)
      const source = await readFile(file, "utf8")
      const install = source.match(/^npm install --save-exact .+$/m)?.[0]
      assert.ok(install && source.includes(preview), file.href)
      const guide = pkg === "frame" ? "start.md" : "README.md"
      const path = pkg + "/docs/" + (lang === "ru" ? "ru/" : "") + guide
      assert.ok((await readFile(new URL(path, packages), "utf8")).includes(install), path)
      if (pkg === "frame") assert.ok(root.includes(install), readme)
      const imports = new Set(Array.from(source.matchAll(/from "(@foldy\/\w+)"/g), m => m[1]!))
      if (pkg === "forecast") imports.add("@foldy/stats")
      const installed = install.split(" ").filter(word => word.startsWith("@foldy/"))
      assert.deepEqual(installed.sort(), [...imports].map(name => name + "@" + project.version).sort(), file.href)
    }
  }
})

test("guide and README links resolve in the selected locale and cover every example", async () => {
  const renderer = await createMarkdownProcessor({ remarkPlugins: [remarkWorkspaceLinks], syntaxHighlight: false })
  for (const lang of languages) {
    const pages = new Map<string, string>()
    for (const guide of guides) {
      const fileURL = new URL(guide.source(lang), packages)
      const source = await readFile(fileURL, "utf8")
      if (guide.slug === "start") assert.ok(source.replaceAll("**", "").includes(project.stability[lang]), fileURL.href)
      const { code } = await renderer.render(source, { fileURL })
      pages.set(url(lang, guide.path), code)
      for (const { key } of explanations(source)) {
        assert.equal(code.split('<p id="idea-' + key + '">').length, 2, key)
      }
    }
    const examples = new Set<string>()
    for (const pkg of libraries) {
      for (const file of await readdir(new URL(pkg + "/examples/", packages))) {
        if (file.endsWith(".ts")) examples.add(url(lang, examplePath(pkg, file.slice(0, -3))))
      }
    }
    const routes = new Set([url(lang), url(lang, "docs"), url(lang, "docs/examples"),
      ...directories.map(section => url(lang, sections[section].path)), ...pages.keys(), ...examples,
      ...references.map(entry => url(lang, entry.path))])
    const check = (link: URL, from: string) => {
      assert.ok(routes.has(link.pathname), from + " → " + link.href)
      if (link.hash) {
        const id = decodeURIComponent(link.hash.slice(1))
        if (link.pathname === url(lang, "docs/reference")) {
          assert.ok(id === "tables" || modules.some(m => m.slug === id), from + " → " + link.href)
          return
        }
        assert.ok(pages.get(link.pathname)?.includes('id="' + id + '"'), from + " → " + link.href)
      }
    }
    for (const [path, html] of pages) {
      for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
        const link = htmlUrl(href!, project.origin + path)
        if (link.origin === project.origin) check(link, path)
      }
    }
    const readme = lang === "en" ? "README.md" : "README.ru.md"
    for (const dir of ["..", ...libraries, "www"]) {
      const fileURL = new URL(dir + "/" + readme, packages)
      const source = await readFile(fileURL, "utf8")
      const { code } = await renderer.render(source, { fileURL })
      const referenced = new Set<string>()
      for (const [, href] of code.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
        if (href!.startsWith("#")) {
          assert.ok(code.includes('id="' + decodeURIComponent(href!.slice(1)) + '"'), fileURL + " → " + href)
          continue
        }
        if (!href!.startsWith(project.origin + base)) continue
        const link = htmlUrl(href!)
        if (["llms.txt", "api/index.json", "api/signatures.json"].some(file => link.pathname === base + file)) continue
        check(link, fileURL.href)
        if (examples.has(link.pathname)) referenced.add(link.pathname)
      }
      if (dir === "..") {
        assert.deepEqual(referenced, examples, readme)
        assert.ok(source.split("\n")[0]?.includes(project.tagline), readme)
        assert.ok(source.replace("[Effect](https://effect.website/)", "Effect").includes(project.description[lang]), readme)
        assert.ok(source.replaceAll("**", "").includes(project.stability[lang]), readme)
      }
    }
  }
})

test("the README pairs ship the same programs, commands and destinations with valid local links", async () => {
  const renderer = await createMarkdownProcessor({ syntaxHighlight: false })
  for (const dir of ["..", ...libraries, "www"]) {
    const versions = await Promise.all(languages.map(async lang => {
      const file = new URL(dir + (lang === "en" ? "/README.md" : "/README.ru.md"), packages)
      const text = await readFile(file, "utf8")
      const prefix = project.origin + base
      const images = Array.from(text.matchAll(/!\[([^\]]+)\]\(([^\s)]+)\)/g), m => m[2]!)
      if (dir !== ".." && dir !== "www") {
        assert.deepEqual(images, ["docs/example.svg"])
        assert.ok(text.includes(url(lang, "docs/examples") + "?pkg=" + dir + "&format=repo"), file.href)
        assert.ok(text.includes("bun install --frozen-lockfile") && text.includes("bun main.ts"), file.href)
      }
      for (const image of images) await access(new URL(image, file))
      const links = Array.from(text.matchAll(/(?:\]\(|href=")(https?:\/\/[^\s)"]+)/g), m => m[1]!)
        .filter(link => link.startsWith(prefix)).map(link => link.slice(prefix.length).replace(/^ru\//, "")).sort()
      return { links, fences: text.match(/^```[^]*?^```$/gm), headings: text.match(/^#+ /gm) }
    }))
    assert.deepEqual(versions[0], versions[1], dir)
  }
  const sources = ["../README", "../CONTRIBUTING", "www/README", "www/AUTHORING", ...libraries.map(pkg => pkg + "/README")]
  for (const source of sources) {
    for (const suffix of [".md", ".ru.md"]) {
      const file = new URL(source + suffix, packages)
      const { code } = await renderer.render(await readFile(file, "utf8"), { fileURL: file })
      for (const [, href] of code.matchAll(/<(?:a|img|source)\b[^>]*\b(?:href|src|srcset)="([^"]+)"/g)) {
        const link = htmlUrl(href!, file)
        if (link.protocol !== "file:") continue
        const msg = file.href + " → " + href
        await assert.doesNotReject(access(link), msg)
        if (!link.hash) continue
        const target = await renderer.render(await readFile(link, "utf8"), { fileURL: link })
        assert.ok(target.code.includes('id="' + decodeURIComponent(link.hash.slice(1)) + '"'), msg)
      }
    }
  }
})
