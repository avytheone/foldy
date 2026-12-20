import { posix } from "node:path"
import { examplePath, guides, languages, type Language } from "./routes.ts"

export const articleSources = new Map(languages.flatMap(lang =>
  guides.map(guide => [guide.source(lang), { lang, slug: guide.slug, path: guide.path, section: guide.section }] as const),
))

// Both the HTML compiler and the plain-text endpoint start from package paths.
export function articleLink(source: string, href: string) {
  const page = articleSources.get(source)
  if (!page || /^(?:[\w+.-]+:|\/|#)/.test(href)) return
  const [path = "", fragment] = href.split("#", 2)
  const target = posix.join(posix.dirname(source), path)
  const example = /^(frame|polars|io|quality|stats|forecast)\/examples\/([\w-]+)\.ts$/.exec(target)
  const next = articleSources.get(target)
  const destination: { path: string; lang: Language } | undefined = example
    ? { lang: page.lang, path: examplePath(example[1]!, example[2]!) } : next
  if (!destination) throw new Error("Unmapped link " + href + " in " + source)
  return { path: destination.path, lang: destination.lang, fragment }
}
