/// <reference types="astro/client" />
import type { MarkdownInstance } from "astro"
import { directories, guides, sections, url, type Language } from "./routes.ts"
import { examples, exampleTitle } from "./examples.ts"
import { apiEntries } from "./api-symbols.ts"
import { explanations, plainText } from "./ideas.ts"
import { defaultText, notes, propertyAliases } from "./reference/properties.ts"
import { byName, propertyLinks, references, publicUses } from "./reference/catalog.ts"
import { modules } from "./reference/groups.ts"
import { overview, synopsis } from "./overview.ts"
import { diagnosticWords, symbolWords, topicWords } from "./discovery.ts"
import { diagnostics } from "./diagnostics.ts"
import type { SearchEntry } from "./search.ts"
import { lesson } from "./lessons.ts"

const markdown = import.meta.glob<MarkdownInstance<Record<string, never>>>(
  "../../../{frame,io,polars,quality,stats,forecast}/docs/{*.md,ru/*.md}", { eager: true },
)

function chapters(lang: Language) {
  return guides.map(guide => {
    const source = guide.source(lang)
    const entry = markdown["../../../" + source]
    if (!entry) throw new Error("Missing guide " + source)
    const headings = entry.getHeadings()
    const title = headings.find(h => h.depth === 1)?.text
    const raw = entry.rawContent()
    const introduction = raw.trim().split(/\n\s*\n/)[1]
    if (!title || !introduction) throw new Error("Missing title or opening paragraph in " + source)
    const description = plainText(introduction)
    const ideas = explanations(raw)
    return { ...guide, source, entry, title, description, ideas, headings: headings.filter(h => h.depth === 2) }
  })
}
export type Chapter = ReturnType<typeof chapters>[number]
const books = new Map<Language, Chapter[]>()
export function book(lang: Language) {
  if (!books.has(lang)) books.set(lang, chapters(lang))
  return books.get(lang)!
}

export const pagePaths = [
  "", "docs", ...directories.map(id => sections[id].path), ...guides.map(guide => guide.path),
  "docs/examples", ...examples.map(example => example.path), ...references.map(entry => entry.path),
]

const failures = new Map<Language, ReturnType<typeof diagnostics>>()
export function failureRows(lang: Language) {
  if (!failures.has(lang)) {
    const source = book(lang).find(page => page.slug === "troubleshooting")!.entry.rawContent()
    failures.set(lang, diagnostics(source))
  }
  return failures.get(lang)!
}

export function failureLinks(name: string, lang: Language) {
  const entry = byName.get(name)
  if (!entry) return []
  const text = (entry.contract.sections ?? []).flatMap(s => s.paragraphs.map(p => p[lang])).join(" ")
  return failureRows(lang).filter(row => row.family === name || row.id === name ||
    name === "StatsErrorReason" && row.family === "StatsError" ||
    row.code.includes("-") && text.includes(row.code))
}

const pinned = ["start", "thinking-in-frames", "csv", "troubleshooting", "Frame.join", "Frame.collect", "Stats.describe", "Forecast.backtest", "Frame.fromRows", "Source.csv", "Stats.Ols", "Frame.summarize"]
const featured = (key: string) => pinned.includes(key) ? pinned.length - pinned.indexOf(key) : 0
function diagnosticTitle(id: string, guide: string) {
  const title = id.replace(/^Frame\./, "")
  return byName.has(title) ? title + " · " + guide : title
}
const words = (text: string) => [...new Set(plainText(text).split(/\s+/))].join(" ")
export function searchIndex(lang: Language): SearchEntry[] {
  const chapters = book(lang)
  const pages = chapters.flatMap(guide => {
    const href = url(lang, guide.path)
    const source = guide.entry.rawContent()
    const [intro, ...body] = source.split(/^## /m)
    const group = sections[guide.section][lang]
    return [
      { title: guide.title, group, href, body: intro?.slice(0, 900), keywords: topicWords[guide.slug], summary: synopsis[guide.slug]?.[lang], featured: featured(guide.slug) },
      ...(guide.slug === "troubleshooting" ? diagnostics(source).map(row => ({
        title: diagnosticTitle(row.id, guide.title),
        group: row.family, href: href + "#" + row.id, body: row.advice,
        keywords: [row.code, row.family, row.id.split(".").at(-1), diagnosticWords[row.id]].join(" "), summary: plainText(row.advice), symbol: true,
      })) : []),
      ...guide.ideas.map(({ key, text }) => ({
        title: lesson(key).title[lang], group: guide.title, href: href + "#idea-" + key,
        body: text + " " + lesson(key).prompt[lang],
      })),
      ...guide.headings.flatMap((heading, i) => {
        const section = { title: heading.text, group: guide.title, href: href + "#" + heading.slug, body: body[i] ?? "" }
        return guide.section === "reference"
          ? [section, ...apiEntries(section.body, href, heading.text).filter(s => !byName.has(s.title))]
          : [section]
      }),
    ]
  })
  return [
    {
      title: lang === "en" ? "What is Foldy?" : "Что такое Foldy?", group: overview.title[lang], href: url(lang, "docs"),
      keywords: "Foldy what is Foldy about introduction что такое Foldy обзор", summary: overview.intro[lang],
    },
    ...[...directories, "examples" as const].map(id => ({
      title: sections[id][lang], href: url(lang, sections[id].path), group: "Foldy",
      keywords: id + (id === "examples" ? " cookbook run examples рецепты запустить примеры" : id === "reference" ? " API reference справочник" : ""),
    })),
    ...modules.map(m => ({
      title: m.name, href: url(lang, "docs/reference") + "#" + m.slug, group: sections.reference[lang], symbol: true,
    })),
    ...references.map(({ name, path, contract, module, fields, aliases, types }) => ({
      title: name, href: url(lang, path), group: module, symbol: true, featured: featured(name),
      keywords: [symbolWords[name], contract.keywords, ...fields.map(f => f.name), ...aliases.map(a => a.module)].join(" "),
      ...(fields.length ? {
        properties: Object.fromEntries(Object.entries(notes[name]!).map(([key, info]) =>
          [key, plainText([info.text[lang], defaultText(info, lang === "en")].filter(Boolean).join(" "))])),
        propertyAliases: propertyAliases(name),
        nullable: fields.filter(f => /\bnull\b/.test(f.type)).map(f => f.name),
      } : {}),
      summary: plainText(contract.summary[lang]),
      body: words([contract.summary[lang], contract.forms, ...aliases.map(a => a.name), ...Object.values(types),
        ...(contract.sections ?? []).flatMap(s => s.paragraphs.map(p => p[lang]))].join(" ")),
    })),
    ...pages,
    ...examples.map(example => ({
      title: example.title[lang], group: exampleTitle(lang), href: url(lang, example.path),
      body: example.result[lang] + " " + example.file + " " + publicUses(example.path).map(s => s.name).join(" "),
    })),
  ]
}

export function inlineTarget(key: string, lang: Language, context?: string) {
  const name = byName.get(key)
  // Ordinary locals, field names and option values can also be adapter
  // exports (Output, result, sum, column, fail). Require a relevant context.
  if (name?.module.endsWith("/adapter") && context !== "adapters") {
    const owner = context && byName.get(context)
    if (!owner || !(owner.module.endsWith("/adapter") || owner.contract.related.includes(key))) return
  }
  if (name) return url(lang, name.path)
  const property = propertyLinks.get(key)
  if (property) return url(lang, property.ref.path) + "#member-" + property.key
  const tag = byName.get("Frame." + key)
  if (tag?.kind === "class" && tag.fields.some(f => f.name === "_tag")) return url(lang, tag.path)
  const diagnostic = failureRows(lang).find(row => row.id === key ||
    row.family === "StatsError" && row.id === "StatsError." + key)
  if (diagnostic) return url(lang, "docs/troubleshooting") + "#" + diagnostic.id
}

// Preserve links to headings that were renamed during the guide reorganization.
// Keep the current slug on the heading itself so new links work in Markdown too.
const previousHeading: Record<string, string> = {
  "get-started": "your-first-query", "первые-шаги": "первый-запрос",
  "read-a-csv-file": "read-csv",
  "side-b-from-stock-counts-to-forecasts": "why-a-record-shop-called-side-b",
  "side-b-от-заказа-до-прогноза": "зачем-здесь-магазин-side-b",
  "save-the-fit-and-keep-the-declaration-in-code": "save-a-fit-with-its-declaration",
}

// Only link bare code spans emitted by Markdown. Existing links, highlighted code and old table IDs stay intact.
export function linkArticle(html: string, lang: Language, slug: string) {
  const seen = new Set<string>()
  const headings = html.replace(/<h[12] id="([^"]+)">/g, (tag, id: string) => {
    const prior = previousHeading[id]
    return prior ? tag + '<span id="' + prior + '" data-former-heading></span>' : tag
  })
  return headings.replace(/<a\b[^>]*>[^]*?<\/a>|<pre\b[^>]*>[^]*?<\/pre>|<code>([A-Za-z][\w.-]*)<\/code>/g, (element, word) => {
    const key = word ?? /^<a href="#([\w.]+)"><code>/.exec(element)?.[1]
    if (!key || word && seen.has(key)) return element
    // Keep diagnostic row permalinks. Only old API table links point to contracts.
    const href = word ? inlineTarget(key, lang, slug) : byName.has(key) && url(lang, byName.get(key)!.path)
    if (!href) return element
    seen.add(key)
    return '<a href="' + href + '"><code>' + key + '</code></a>'
  })
}
