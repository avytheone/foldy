import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import test from "node:test"
import { createMarkdownProcessor } from "@astrojs/markdown-remark"
import { remarkWorkspaceLinks } from "../src/docs/remark-workspace-links.ts"
import { statEntries } from "../src/docs/stat-symbols.ts"
import { Distribution, Stats } from "@foldy/stats"
import { base, examplePath, guides, languages, url } from "../src/docs/routes.ts"

const packages = new URL("../../", import.meta.url)
const libraries = ["frame", "io", "polars", "stats"]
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
    const structure = (doc: string) => doc.match(/^#+ |<!-- interactive(?::[a-z-]+)? -->|```[^]*?```/gm)
    assert.deepEqual(structure(en), structure(ru), guide.slug)
    assert.equal(en.match(/^# /gm)?.length, 1, guide.slug)
  }
})

test("guide links resolve within the selected locale on GitHub project Pages", async () => {
  const renderer = await createMarkdownProcessor({ remarkPlugins: [remarkWorkspaceLinks], syntaxHighlight: false })
  for (const lang of languages) {
    const pages = new Map<string, string>()
    for (const guide of guides) {
      const fileURL = new URL(guide.source(lang), packages)
      const { code } = await renderer.render(await readFile(fileURL, "utf8"), { fileURL })
      pages.set(url(lang, guide.path), code)
      if (guide.slug === "stats-api") {
        const entries = statEntries(await readFile(fileURL, "utf8"), url(lang, guide.path), guide.slug)
        const symbols = [
          ...Object.keys(Stats).map(name => "Stats." + name),
          ...Object.keys(Distribution).map(name => "Distribution." + name),
        ]
        assert.deepEqual(entries.map(row => row.title).sort(), symbols.sort())
        for (const entry of entries) assert.equal(code.split('id="' + entry.title + '"').length, 2, entry.href)
      }
    }
    const routes = new Set([url(lang, "docs"), url(lang, "docs/examples"), ...pages.keys()])
    for (const pkg of libraries) {
      for (const file of await readdir(new URL(pkg + "/examples/", packages))) {
        if (file.endsWith(".ts")) routes.add(url(lang, examplePath(pkg, file.slice(0, -3))))
      }
    }
    for (const [path, html] of pages) {
      for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
        const link = new URL(href!, "https://docs.invalid" + path)
        if (link.origin !== "https://docs.invalid") continue
        assert.ok(routes.has(link.pathname), path + " → " + href)
        if (link.hash) {
          const id = decodeURIComponent(link.hash.slice(1))
          assert.ok(pages.get(link.pathname)?.includes('id="' + id + '"'), path + " → " + href)
        }
      }
    }
  }
})
