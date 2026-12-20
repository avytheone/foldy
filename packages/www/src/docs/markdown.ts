import { savedExample } from "../demos/home-examples.ts"
import { gallery, result } from "../demos/home/gallery.ts"
import { columns, inputs } from "../demos/home/sources.ts"
import { decisions } from "../demos/home/decisions.ts"
import { packages, setup } from "./home.ts"
import { book, failureLinks, type Chapter } from "./content.ts"
import { articleLink } from "./links.ts"
import { descriptions, overview, shortcuts, synopsis } from "./overview.ts"
import { course } from "./course.ts"
import { exampleIdea, lesson } from "./lessons.ts"
import { chapters, examples } from "./examples.ts"
import { examplesFor, recipes, requiredFiles, workedExamples, type Example } from "./cookbook.ts"
import { options as inferenceLabels } from "./inference.ts"
import { observations } from "../demos/inference.ts"
import { byName, byPath, inferences, publicUses, callable, importLine, instanceMembers, isService, namespaceMembers, receiver,
  relatedTypes, type Reference } from "./reference/catalog.ts"
import { declarationPositions, defaultText, notes } from "./reference/properties.ts"
import { modules } from "./reference/groups.ts"
import { base, directories, github, markdownUrl, partIds, parts, project, sectionIds, sections,
  topicHeadings, url, type Language } from "./routes.ts"

const link = (label: string, href: string) => "[" + label + "](" + href + ")"
const item = (label: string, href: string, body?: string) =>
  "- " + link(label, href) + (body ? " — " + body : "")
const inline = (code: string) => "`" + code + "`"
const block = (code: string, lang = "ts") => "```" + lang + "\n" + code.trimEnd() + "\n```"
const sourceUrl = (file: string) => github + "/blob/main/packages/" + file
const list = (items: string[]) => items.join("\n")
const section = (text: string) => "## " + text
const join = (lines: (string | false | undefined)[]) => lines.filter(Boolean).join("\n\n") + "\n"
const apiLinks = (lang: Language, links: { name: string; path: string }[]) =>
  links.map(({ name, path }) => link(inline(name), markdownUrl(lang, path))).join(" · ")
const apiInCode = (lang: Language, path: string) => {
  const links = publicUses(path)
  return links.length ? section(lang === "en" ? "API in this code" : "API в коде") + "\n\n" + apiLinks(lang, links) : ""
}

// Plain Markdown has no generated HTML ids. Point fragments at the localized
// web page and keep whole-document links within the text edition.
function rewriteLinks(lang: Language, page: Chapter, text: string) {
  return text.replace(/\]\(([^\s)]+)\)/g, (original, href: string) => {
    if (href.startsWith("#")) return "](" + url(lang, page.path) + href + ")"
    const next = articleLink(page.source, href)
    if (!next) return original
    const path = next.fragment ? url(next.lang, next.path) + "#" + next.fragment : markdownUrl(next.lang, next.path)
    return "](" + path + ")"
  })
}

function symbolPage(lang: Language, ref: Reference) {
  const { name, contract, module, program, aliases } = ref
  const en = lang === "en"
  const instance = receiver(ref)
  const guide = book(lang).find(g => g.slug === contract.guide)!
  const signatures = callable(ref)
  const declared = new Set(declarationPositions(ref).values())
  const fields = ref.fields.filter(f => !declared.has(f.name))
  const members = [...namespaceMembers(ref), ...instanceMembers(ref)]
  const fails = failureLinks(name, lang)
  const related = [...new Set([...contract.related, ...relatedTypes(ref).map(r => r.name)])].map(key => byName.get(key)!)
  const files = examplesFor(name)
  const alternate = name === program.symbols[0] && program.alternate
  const styleLabel = (style: "pipe" | "direct") => style === "direct" ? (en ? "Direct call" : "Прямой вызов")
    : (en ? "In a pipe" : "Внутри pipe")
  const types = [
    section("TypeScript"),
    ...signatures.map((s, i) => (signatures.length > 1 ? (en ? "Overload " : "Перегрузка ") + (i + 1) + "\n\n" : "") + block(s.signature)),
    isService(ref) && ((en ? "Effect service key. Use " : "Ключ сервиса Effect. Используйте ") + inline("yield* " + name) +
      (en ? " inside " : " в ") + inline("Effect.gen") + "."),
    !isService(ref) && signatures.length < ref.signatures.length && (en
      ? "The shared type also has an uncallable field shorthand (`field: never`). Use options."
      : "У общего типа есть неприменимая форма `field: never`. Передавайте настройки."),
    ref.declaration && block(ref.declaration),
    !!fields.length && block(fields.map(f => f.name + (f.optional ? "?" : "") + ": " + f.type).join("\n")),
    list(Object.entries(notes[name] ?? {}).map(([key, info]) =>
      item(inline(name + "." + key), url(lang, ref.path) + "#member-" + key, [info.text[lang], defaultText(info, en)].filter(Boolean).join(" ")) +
      (info.example ? " " + link(en ? "Example" : "Пример", markdownUrl(lang, byName.get(info.example)!.path)) : ""))),
    !!members.length && apiLinks(lang, members),
    !!ref.helpers.length && "### " + (en ? "Supporting types" : "Типы из сигнатуры"),
    ...ref.helpers.map(h => block(h)),
    !!aliases.length && "### " + (en ? "Other import paths" : "Другие пути импорта"),
    list(aliases.map(a => "- " + inline(importLine(a)) + " · " + inline(a.access === "typeof" ? "typeof " + a.name : a.name))),
  ]
  const typeFirst = ref.kind === "type" || ref.kind === "value"
  return join([
    "# " + name, inline(module) + " · " + ref.kind,
    contract.summary[lang], block(importLine(ref)),
    instance && inline(instance.name + ": " + instance.type) + " · " + apiLinks(lang, [instance.target]),
    ref.access === "type" && name !== ref.binding && inline(name),
    contract.forms && block(contract.forms, "text"),
    contract.resultType && (en ? "Result " : "Результат ") + inline(contract.resultType),
    ...(typeFirst ? types : []),
    section(en ? "Runnable example" : "Исполняемый пример"),
    link(en ? "Install the packages used by the example" : "Установите пакеты из примера", markdownUrl(lang, "docs/start")) +
      (en ? ". Save as `main.ts` in your project and run `bun main.ts`." : ". Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`."),
    alternate && "### " + styleLabel(alternate.style === "pipe" ? "direct" : "pipe"),
    block(program.code),
    alternate && "### " + styleLabel(alternate.style),
    alternate && block(alternate.code),
    alternate ? "### " + (en ? "Expected output of either program" : "Результат обоих вариантов") : en ? "Expected output" : "Результат",
    block(JSON.stringify(program.expected), "json"),
    ...(contract.sections ?? []).flatMap(topic => [section(topic.title[lang]), ...topic.paragraphs.map(p => p[lang])]),
    ...(!typeFirst ? types : []),
    !!fails.length && section(en ? "Troubleshooting" : "Диагностика"),
    list(fails.map(f => item(inline(f.code), url(lang, "docs/troubleshooting") + "#" + f.id,
      rewriteLinks(lang, book(lang).find(g => g.slug === "troubleshooting")!, f.advice)))),
    section(en ? "See also" : "См. также"),
    item(guide.title, markdownUrl(lang, guide.path)),
    list(files.slice(0, 3).map(file => item(file.title[lang], markdownUrl(lang, file.path)))),
    apiLinks(lang, related),
    link(en ? "Source" : "Исходник", sourceUrl(ref.source) + "#L" + ref.line),
  ])
}

function courseMap(lang: Language) {
  return partIds.map(id => join([
    "### " + parts[id][lang], course[id].task[lang],
    list(book(lang).filter(g => g.part === id).map(g => item(g.title, markdownUrl(lang, g.path)))),
  ])).join("\n").trimEnd()
}

function typeComparison(lang: Language) {
  return inferences.map(({ code, types, problem }, i) => {
    const [label, caption] = inferenceLabels[lang][i]!
    return join([
      "### " + label, block(code, "text"),
      list(types.map(step => "- " + inline("Frame.Row<typeof " + step.name + ">") + " → " +
        inline("{ " + step.fields.join(", ") + " }"))),
      problem ? block("TS" + problem.code + " " + problem.message, "text") : block(JSON.stringify(observations[i]), "json"),
      caption,
    ])
  }).join("\n").trimEnd()
}

function chapterPage(lang: Language, page: Chapter) {
  const en = lang === "en"
  const raw = page.entry.rawContent()
  const check = page.part && course[page.part]
  const chapter = raw.split(/(^```[^]*?^```[ \t]*$)/gm).map((text, i) => i % 2 ? text :
    rewriteLinks(lang, page, text).replace(/<!-- course -->/g, () => courseMap(lang))
      .replace(/<!-- interactive:inference -->/g, () => typeComparison(lang))
      .replace(/<!-- interactive(?::([a-z-]+))? -->/g, (_, demo) =>
        link(en ? "Open the interactive example" : "Открыть интерактивный пример",
          url(lang, page.path) + "#demo-" + (demo ?? page.slug)))
      .replace(/<!-- idea:([a-z-]+) -->/g, (_, key) => {
        const idea = lesson(key)
        return "**" + idea.title[lang] + "**. " + idea.prompt[lang] + "\n\n" +
          list(idea.options.map(o => "- " + o.label[lang] + " → " + o.answer[lang] + ". " + o.note[lang]))
      })).join("")
  return join([
    chapter.trim(),
    check && check.last === page.slug && section(en ? "Your decision" : "Ваше решение"),
    check && check.last === page.slug && check.exercise[lang],
    check && check.last === page.slug && check.explanation[lang],
    apiInCode(lang, page.path),
    page.section === "reference" && section(en ? "Full contracts" : "Полные контракты"),
    page.section === "reference" && apiLinks(lang, Array.from(raw.matchAll(/^\| `([\w.]+)` \|/gm), m => m[1]!).flatMap(name => byName.get(name) ?? [])),
  ])
}

function examplePage(lang: Language, example: Example) {
  const en = lang === "en"
  const guide = book(lang).find(g => g.slug === example.guide)!
  const idea = exampleIdea(example, guide.ideas)
  const files = requiredFiles(example)
  return join([
    "# " + example.title[lang], example.result[lang],
    link(en ? "Setup" : "Подготовка", markdownUrl(lang, "docs/start")) + (en ? ". Run from the repository root." : ". Запустите из корня репозитория."),
    block("bun packages/" + example.file, "sh"),
    !!files.length && (en ? "When copying this program, include these files in the same folder." : "При копировании программы добавьте в тот же каталог следующие файлы."),
    list(files.map(file => item(file.name + ".ts", markdownUrl(lang, file.path)))),
    link(example.file, sourceUrl(example.file)), block(example.code),
    idea.text, link(guide.title, markdownUrl(lang, guide.path)), apiInCode(lang, example.path),
  ])
}

function homepage(lang: Language) {
  const en = lang === "en"
  const doc = (slug: string) => markdownUrl(lang, "docs/" + slug)
  return join([
    "# " + project.tagline,
    project.description[lang],
    link(en ? "Get started" : "Первые шаги", doc("start")) + " · " +
      link(en ? "Why Foldy?" : "Зачем нужен Foldy", doc("why-foldy")),
    section(en ? "Install from npm" : "Установка из npm"),
    project.stability[lang], project.release[lang],
    link(en ? "Release notes" : "Что в выпуске", github + "/releases/tag/v" + project.version),
    block(setup, "sh"),
    en ? "Run the commands above in an empty directory. Save each program below in its own file there. Run it with Node.js 24 or Bun. The sample data are fictional."
      : "Выполните команды выше в пустой папке. Сохраните каждую программу в отдельном файле в этой папке и запустите с помощью Node.js 24 или Bun. Данные в примерах вымышлены.",
    ...gallery.flatMap(scene => [
      section(scene.title[lang] + " · " + scene.heading[lang]),
      scene.intro[lang], block(scene.code(scene.initial)), block(JSON.stringify(result(scene.start)), "json"),
      scene.detail[lang],
      link(scene.guide[lang], doc(scene.path)) + " · " + link(inline(scene.api), markdownUrl(lang, byName.get(scene.api)!.path)),
    ]),
    section(en ? "Four sources, one query" : "Четыре источника, один запрос"),
    en ? "Compute each day’s share of purchases with more than five records. All four sources yield the same row type."
      : "Посчитаем по дням долю чеков, в которых больше пяти пластинок. Все четыре источника дают один и тот же тип строки.",
    block("type Row = {\n" + Object.entries(columns).map(([field, type]) => "  " + field + ": " + type).join("\n") + "\n}"),
    list(inputs.map(entry => item(entry.label[lang], doc(entry.path),
      inline(entry.method) + " → " + inline(entry.executor) + ". " + inline(entry.frameType) + ". " + entry.text[lang]))),
    link(en ? "Compare the results" : "Сверить результаты", doc("source-parity")),
    section(en ? "Two prices for one record?" : "Две цены на одну пластинку?"),
    en ? "A left join keeps titles with a missing price. A many-to-one join checks uniqueness on the right. Two prices for Relay fail with DataViolation (duplicate-join-key)."
      : "Левое соединение сохраняет альбомы без цены. Условие many-to-one проверяет уникальность справа. Две цены для Relay дают ошибку DataViolation (duplicate-join-key).",
    link(en ? "Run the three cases" : "Сравнить три прайса", doc("examples/frame/join")),
    section(en ? "From estimates to decisions" : "От оценки к решению"),
    ...decisions(lang).items.flatMap(d => ["### " + d.heading, d.body, link(d.label, doc(d.path))]),
    section(en ? "Try a different price" : "Измените цену"),
    en ? "Fit a model once on six shifts. Effect Atom updates the forecast as the inputs change. The estimates alone cannot establish a causal effect."
      : "Обучите модель на шести сменах. Effect Atom обновит прогноз при изменении исходных данных. Сам по себе прогноз не доказывает причинную связь.",
    savedExample(lang).body + " " + link("sales.ts", doc("examples/stats/sales")),
    link(en ? "Run a shift" : "Прогноз на смену", doc("examples/stats/what-if")) + " · " +
      link(en ? "Save a model" : "Сохранить модель", doc("fit-and-save")),
    section(en ? "Choose a package" : "Что подключить"),
    en ? "Start with `@foldy/frame` and `effect` for arrays and streams. Sorting can buffer the whole input. A profile tracks distinct values in each selected column. Training keeps the selected observations in memory."
      : "Для массивов и потоков хватит `@foldy/frame` и `effect`. Для сортировки может понадобиться весь вход. При построении профиля хранятся разные значения каждого выбранного столбца. При обучении выборка хранится в памяти.",
    link(en ? "Set limits" : "Как задать лимиты", doc("large-inputs")) + " · " +
      link(en ? "Compare with pandas, Polars and SQL" : "Сравнить с pandas, Polars и SQL", doc("other-dataframes")),
    list(packages.map(p => item(inline(project.scope + "/" + p.pkg), doc(p.guide), p.intro[lang]) +
      " " + link(p.activity[lang], doc("examples/" + p.example)))),
    section(en ? "Explore Foldy" : "Изучить Foldy"),
    list(sectionIds.map(id => item(sections[id][lang], markdownUrl(lang, sections[id].path), descriptions[id][lang]))),
    list([item("llms.txt", base + "llms.txt"), item("API index", base + "api/index.json"), item("TypeScript", base + "api/signatures.json")]),
  ])
}

export function markdownPage(lang: Language, path: string): string {
  const en = lang === "en"
  const ref = byPath.get(path)
  if (ref) return symbolPage(lang, ref)
  const pages = book(lang)
  const page = pages.find(g => g.path === path)
  if (page) return chapterPage(lang, page)
  const example = examples.find(e => e.path === path)
  if (example) return examplePage(lang, example)
  if (path === sections.examples.path) {
    return join([
      "# " + sections.examples[lang], descriptions.examples[lang],
      link(en ? "Install Foldy" : "Установка Foldy", markdownUrl(lang, "docs/start")),
      section(en ? "Programs from the guides" : "Программы из руководств"),
      list(workedExamples(lang).map(entry => item(entry.title, markdownUrl(lang, entry.path), entry.heading))),
      section(en ? "Single-file programs with expected output" : "Программы в одном файле с ожидаемым результатом"),
      list(recipes(lang).map(entry => item(entry.name, markdownUrl(lang, entry.path), entry.summary) +
        (entry.names.length > 1 ? " · " + apiLinks(lang, entry.names.slice(1).map(name => byName.get(name)!)) : ""))),
      ...chapters.flatMap(c => [section(c[lang]), list(c.examples.map(e => item(e.title[lang], markdownUrl(lang, e.path), inline(e.file))))]),
    ])
  }
  const area = directories.find(id => sections[id].path === path)
  if (area) {
    const topics = topicHeadings(area, lang)
    return join([
      "# " + sections[area][lang], descriptions[area][lang],
      ...(area === "reference" ? modules.flatMap(m => [
        section(m.name), ...m.groups.flatMap(group => ["### " + group.title[lang], apiLinks(lang, group.names)]),
        ...m.aliases.flatMap(group => [
          "### " + (en ? "Re-exports" : "Повторный экспорт") + " · " + group.label[lang],
          apiLinks(lang, group.names),
        ]),
      ]) : []),
      ...(topics.length ? topics : [undefined]).flatMap(topic => [
        section(topic?.text ?? (en ? "Comparison tables" : "Сравнительные таблицы")),
        list(pages.filter(p => p.section === area && p.topic === topic?.slug).map(g =>
          item(g.title, markdownUrl(lang, g.path), synopsis[g.slug]?.[lang] ?? g.description))),
      ]),
    ])
  }
  if (!path) return homepage(lang)
  if (path !== "docs") throw new Error("Missing Markdown for " + path)
  return join([
    "# Foldy · " + overview.title[lang], overview.intro[lang],
    project.stability[lang], project.release[lang],
    link(en ? "Why Foldy?" : "Зачем нужен Foldy", markdownUrl(lang, "docs/why-foldy")),
    list(sectionIds.map(id => item(sections[id][lang], markdownUrl(lang, sections[id].path), descriptions[id][lang]))),
    section(en ? "Common tasks" : "Частые задачи"),
    list(shortcuts.map(s => item(s.label[lang], markdownUrl(lang, "docs/" + s.slug)))),
    section(en ? "Machine-readable documentation" : "Документация для программ"),
    list([item("llms.txt", base + "llms.txt"), item("API index", base + "api/index.json"), item("TypeScript", base + "api/signatures.json")]),
  ])
}
