import { book } from "./content.ts"
import { examples, chapters } from "./examples.ts"
import { lesson, exampleIdea } from "./lessons.ts"
import { topicWords, synonymText } from "./discovery.ts"
import { plainText } from "./ideas.ts"
import { byName, publicUses, type Reference } from "./reference/catalog.ts"
import { modules } from "./reference/groups.ts"
import { libraries, url, type Language } from "./routes.ts"
import { normalize } from "./search.ts"

export type Example = typeof examples[number]
export const dependencies = (entry: Example) =>
  examples.filter(e => e.pkg === entry.pkg && entry.code.includes('"./' + e.name + '.ts"'))

// Include the full closure for copied programs such as a forecast that imports
// several model declarations, each of which also imports the series.
export function requiredFiles(example: Example) {
  const found = new Set([example])
  for (const entry of found) for (const dependency of dependencies(entry)) found.add(dependency)
  return [...found].slice(1)
}

const programs = new Set<Reference["program"]>()
const snippets = modules.flatMap(m => m.groups.flatMap(group => group.names.flatMap(symbol => {
  const { program } = symbol
  if (programs.has(program) || program.symbols[0] !== symbol.name) return []
  programs.add(program)
  return [symbol]
})))

const mention = new Map(examples.map(e => [e, publicUses(e.path)]))
export const examplesFor = (name: string) => examples.filter(file => mention.get(file)!.some(s => s.name === name))
const codeTokens = (code: string) =>
  [...new Set(code.match(/@foldy\/[\w/-]+|\b(?:[A-Z]\w*\.)+[a-zA-Z]\w*|\.\w+(?=\()/g))].join(" ")
const keywords = (names: string[]) => names.map(name => synonymText(name, byName.get(name)?.contract.keywords)).join(" ")
const files = (code: string, pkg: string) =>
  libraries.filter(id => id === pkg || code.includes('"@foldy/' + id)).join(" ")

export function recipes(lang: Language) {
  return snippets.map(entry => {
    const { program, contract, name, pkg, path } = entry
    const names = program.symbols
    return {
      name, pkg, path, names, summary: plainText(contract.summary[lang]),
      variants: names.slice(1).map(key => {
        const ref = byName.get(key)!
        return { name: key, href: url(lang, ref.path) + "#example", summary: plainText(ref.contract.summary[lang]) }
      }),
      packages: files(program.code, pkg),
      terms: normalize([codeTokens(program.code), keywords(names), names.join(" "), publicUses(name).map(s => s.name).join(" ")].join(" ")),
    }
  })
}

// A guide can contain independent solutions to several tasks (for example
// reading and writing missing CSV cells). Point at the actual worked section.
export function workedExamples(lang: Language) {
  return book(lang).filter(page => page.section === "guides").flatMap(page => {
    const sections = page.entry.rawContent().split(/^## /m).slice(1)
    return sections.flatMap((section, index) => {
      const code = Array.from(section.matchAll(/^\x60{3}ts\r?\n([^]*?)^\x60{3}/gm), m => m[1]!).join("\n")
      if (!code) return []
      const heading = page.headings[index]!
      return [{
        path: page.path, title: page.title, heading: heading.text, slug: heading.slug,
        packages: files(code, page.pkg),
        terms: normalize([topicWords[page.slug], codeTokens(code)].join(" ")),
      }]
    })
  })
}

export function fileTerms(example: Example, lang: Language) {
  const guide = book(lang).find(page => page.slug === example.guide)!
  const { key } = exampleIdea(example, guide.ideas)
  const symbols = mention.get(example)!.map(link => link.name)
  return {
    packages: files(example.code, example.pkg),
    terms: normalize([example.file, example.result[lang], lesson(key).title[lang],
      keywords(symbols), codeTokens(example.code)].join(" ")),
  }
}

export function exampleHeadings(lang: Language) {
  const heading = (slug: string, text: string) => ({ slug, text, translation: slug })
  return [
    heading("single-file", lang === "en" ? "Single-file programs" : "Программы в одном файле"),
    ...chapters.map((chapter, i) => heading("part-" + (i + 1), chapter[lang])),
  ]
}
