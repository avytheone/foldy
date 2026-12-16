/// <reference types="astro/client" />
import type { MarkdownInstance } from "astro"
import { guides, sections, url, type Language } from "./routes.ts"
import { examples, exampleTitle } from "./examples.ts"
import { statEntries } from "./stat-symbols.ts"

const markdown = import.meta.glob<MarkdownInstance<Record<string, never>>>(
  "../../../{frame,io,polars,stats}/docs/{*.md,ru/*.md}", { eager: true },
)

export function book(lang: Language) {
  return guides.map(guide => {
    const source = guide.source(lang)
    const entry = markdown["../../../" + source]
    if (!entry) throw new Error("Missing guide " + source)
    const headings = entry.getHeadings()
    const title = headings.find(h => h.depth === 1)?.text
    const introduction = entry.rawContent().trim().split(/\n\s*\n/)[1]
    if (!title || !introduction) throw new Error("Missing title or opening paragraph in " + source)
    const description = introduction.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[`*]/g, "").replace(/\s+/g, " ")
    return { ...guide, source, entry, title, description, headings: headings.filter(h => h.depth === 2) }
  })
}
export type Chapter = ReturnType<typeof book>[number]

export const pagePaths = [
  "", "docs", ...guides.map(guide => guide.path),
  "docs/examples", ...examples.map(example => example.path),
]

export function searchIndex(lang: Language) {
  const chapters = book(lang)
  const pages = chapters.flatMap(guide => {
    const href = url(lang, guide.path)
    const source = guide.entry.rawContent()
    const [intro, ...body] = source.split(/^## /m)
    const group = sections[guide.section][lang]
    return [
      { title: guide.title, group, href, body: intro?.slice(0, 900) },
      ...(guide.slug === "stats-api" ? statEntries(source, href, guide.title) : []),
      ...guide.headings.flatMap((heading, i) => {
        const section = { title: heading.text, group: guide.title, href: href + "#" + heading.slug, body: body[i] ?? "" }
        if (guide.slug !== "models") return [section]
        // Index the expressions in the model guide's table at the section that explains them.
        const methods = section.body.matchAll(/^\| `(?:yield\* )?((?:Sales|model)\.\w+)[^`]*` \| (.+)$/gm)
        return [section, ...Array.from(methods, ([, title, body]) => ({ ...section, title: title!, body: body! }))]
      }),
    ]
  })
  return [
    ...pages,
    ...examples.map(example => ({
      title: example.title[lang], group: exampleTitle(lang), href: url(lang, example.path),
      body: example.result[lang] + " " + example.file + " " + (example.code.match(/\b[A-Z]\w*\.\w+/g) ?? []).join(" "),
    })),
  ]
}
