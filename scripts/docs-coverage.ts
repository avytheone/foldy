// Authoring tool. Like the product sketches, these repository-specific reports
// live in .dream/ and are never part of the static site.
import { deepStrictEqual, ok } from "node:assert/strict"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { apiEntries } from "../packages/www/src/docs/api-symbols.ts"
import { guides, markdownUrl, url } from "../packages/www/src/docs/routes.ts"
import { scanUses, type Category } from "../packages/www/src/docs/usage.ts"
import { notes } from "../packages/www/src/docs/reference/properties.ts"
import { settings } from "../packages/www/src/docs/reference/options.ts"
import { callable, inventory, references } from "../packages/www/src/docs/reference/catalog.ts"

const read = (file: string) => readFileSync(file, "utf8")
const destination = ".dream/docs"
const categories: Category[] = ["test", "types", "example", "snippet", "concept", "guide", "lesson"]
const tables = new Set(guides.filter(g => g.section === "reference").flatMap(g =>
  apiEntries(read("packages/" + g.source("en")), "", "").map(entry => entry.title)))
const { inventory: actual, sources, mentions } = scanUses(true)

function used() {
  return { test: new Set<string>(), types: new Set<string>(), example: new Set<string>(), snippet: new Set<string>(),
    concept: new Set<string>(), guide: new Set<string>(), lesson: new Set<string>() }
}
const uses = new Map(inventory.map(s => [s.name, used()]))
for (const { category, key, path } of sources.values()) {
  for (const name of mentions.get(path) ?? []) uses.get(name)![category].add(key)
}
deepStrictEqual(actual.map(s => s.name), inventory.map(s => s.name), "A consumer changed the inventory")
const records = references.map(ref => {
  const usages = uses.get(ref.name)!
  const { module, name, access, binding, kind, source, line, aliases } = ref
  const program = ref.program.symbols[0]!
  const members = [...new Set(ref.fields.map(f => f.name))].sort().map(key => {
    const note = notes[name]?.[key]
    return {
      key, aliases: note?.aliases ?? [], documented: !!note, option: !!settings[name],
      ...(note && Object.hasOwn(note, "defaultValue") ? { defaultValue: note.defaultValue } : {}),
      reference: url("ru", ref.path) + "#member-" + key,
    }
  })
  return {
    module, name, access, binding, kind, aliases, source: "packages/" + source + "#L" + line,
    reference: url("ru", ref.path), markdown: markdownUrl("en", ref.path), comparison: tables.has(name),
    signatures: ref.signatures.length, callableSignatures: callable(ref).length, members,
    alternateForm: name === program ? ref.program.alternate?.style : undefined,
    relatedChapter: ref.contract.guide, program, explicitInProgram: usages.snippet.has(program),
    occurrences: Object.fromEntries(categories.map(group => [group, [...usages[group]].sort()])) as Record<Category, string[]>,
  }
}).sort((a, b) => a.module.localeCompare(b.module, "en") || a.name.localeCompare(b.name, "en"))
for (const name of ["Frame.fromRows", "expr.gt", "Stats.describe", "Forecast.backtest"]) {
  const evidence = uses.get(name)!
  ok(evidence.test.size && evidence.example.size && evidence.snippet.size, "No evidence for " + name)
}
const missing = records.filter(r => !r.explicitInProgram).map(r => r.name + " in " + r.program)
if (missing.length) {
  console.error("Examples without a direct TypeScript reference:", missing.join(", "))
  process.exitCode = 1
}
writeReport()

function writeReport() {
  const modules = [...new Set(records.map(r => r.module))]
  const count = <T>(rows: T[], test: (row: T) => unknown) => rows.filter(test).length
  const summary = (label: string, group: typeof records) => [
    label, group.length, count(group, s => s.comparison), count(group, s => s.explicitInProgram),
    ...categories.filter(c => c !== "snippet").map(c => count(group, s => s.occurrences[c].length)),
  ].join(" | ")
  const line = (cells: (string | number)[]) => "| " + cells.join(" | ") + " |"
  const fields = records.flatMap(r => r.members)
  const rows = [
    "# Покрытие по именам API",
    "",
    "Сформировано командой `bun run docs:coverage`. [Как читать результаты](./coverage.md) · [Все пути импорта и файлы](./api-coverage.json).",
    "",
    "## Число символов с явным использованием",
    "",
    "| Основной модуль | Страницы | Таблица | В своём примере | Тест | Проверка типов | Файл | Старт и концепции | Руководства | Уроки |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...modules.map(m => line([summary("`" + m + "`", records.filter(r => r.module === m))])),
    line([summary("Всего", records)]),
    "",
    "У " + count(records, r => r.alternateForm) + " основных операций есть второй исполняемый вариант вызова. " +
      "В JSON перечислены поля и методы с собственными якорями (" + fields.length + "). Пояснения на двух языках есть у " +
      count(fields, f => f.documented) + " полей и методов. Настроек в этой группе — " +
      count(fields, f => f.option) + ". Фиксированных значений по умолчанию в явном виде — " +
      count(fields, f => Object.hasOwn(f, "defaultValue")) + ".",
    "",
    "В каждой строке ниже указано число разных файлов или глав с явным обращением. Совместное использование примера несколькими символами учитывается для каждого из них. Ноль означает, что прямых обращений в этой категории не найдено. Повторные экспорты объединены с основным именем.",
    "",
  ]
  for (const module of modules) {
    rows.push("## " + module, "",
      "| Имя и исходник | Вид | Таблица | Пример в справочнике | Тест | Типы | Файл | Старт и концепции | Руководства | Уроки |",
      "| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |")
    for (const r of records.filter(r => r.module === module)) {
      const refs = ["[`" + r.name + "`](../../" + r.source + ")", r.kind, r.comparison ? "да" : "—",
        "`" + r.program + "`"]
      rows.push(line([...refs, ...categories.filter(c => c !== "snippet").map(c => r.occurrences[c].length)]))
    }
    rows.push("")
  }
  mkdirSync(destination, { recursive: true })
  writeFileSync(destination + "/api-coverage.md", rows.join("\n"))
  writeFileSync(destination + "/api-coverage.json", JSON.stringify(records, null, 2) + "\n")
  console.log(rows.slice(6, 9 + modules.length).join("\n"))
  console.log("Inspected", sources.size, "consumer files including standalone examples and virtual snippets.")
}
