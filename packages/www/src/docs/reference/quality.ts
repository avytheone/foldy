import { t } from "../ideas.ts"
import { describe, dual } from "./concise.ts"
import type { Contract } from "./contracts.ts"
import { example } from "./program.ts"

export const quality: Record<string, Contract> = {
  Quality: describe("quality", "Quality.profile Quality.assess Quality.diff Quality.enforce",
    "Measure scalar columns, compare the results and decide which failures should stop the next step.",
    "Измеряйте скалярные столбцы, сравнивайте результаты и решайте, при каких нарушениях стоит остановиться."),
  "Quality.profile": describe("quality", "Quality.Profile Quality.assess Quality.diff Frame.summarize Frame.nUnique Stats.describe",
    "Run one global summary over explicitly named scalar columns. Collect just the summary row.",
    "Выполняет одну общую сводку по явно заданным скалярным столбцам. Собирает только итоговую строку.", {
      forms: dual("Quality.profile", '"sku", "fee"'), resultType: "Quality.Profile",
      keywords: "profile completeness uniqueness duplicate count missing rate профиль полнота уникальность повторы пропуски",
      notes: [
        t("Use distinct nonempty names as literals or a fixed tuple. At least one is required. Select nested values into scalar columns first. Each run covers the entire supplied query, with no sampling.",
          "Передайте разные непустые имена литералами или фиксированным кортежем. Нужно хотя бы одно имя. Вложенные значения сначала вынесите в скалярные столбцы. Каждый запуск охватывает весь результат запроса без выборки."),
        t("The Effect keeps the source errors and services and adds `Frame.Failure` and `Frame.Executor`. A simple local stream opens once. Exact distinct counting holds a set per column. Polars runs supported summaries natively.",
          "Effect сохраняет ошибки и сервисы источника, добавляя `Frame.Failure` и `Frame.Executor`. Простой локальный поток открывается один раз. Точный подсчёт разных значений хранит множество на каждый столбец. Polars выполняет поддерживаемые сводки нативно."),
      ],
    }),
  "Quality.Profile": describe("quality", "Quality.profile Quality.ColumnProfile Quality.diff",
    "A measurement of the supplied query. Selected names remain available when the query returns zero rows.",
    "Результат измерения запроса. Имена выбранных столбцов сохраняются даже при отсутствии строк."),
  "Quality.ColumnProfile": describe("quality", "Quality.Profile Quality.Difference Frame.nUnique",
    "Five measures for one column. A difference uses the same keys for signed changes.",
    "Пять показателей одного столбца. При сравнении те же ключи содержат изменения со знаком."),
  "Quality.assess": describe("quality", "Quality.Rules Quality.Report Quality.Check Quality.enforce",
    "Check rules against a profile in memory. Get all violations without executing the query again.",
    "Проверяет правила по готовому профилю. Возвращает все нарушения без повторного выполнения запроса.", {
      forms: "Quality.assess(profile, { minRows: 1, columns: { sku: { unique: true } } })",
      resultType: "Quality.Report",
      notes: [
        t("Check `minRows` first, then column names in ascending string order. Each column runs `required`, `unique` and `maxMissingRate` in that order when enabled. Every bound is inclusive.",
          "Сначала проверяется `minRows`, затем столбцы по возрастанию имён. Для каждого столбца включённые проверки идут в порядке `required`, `unique`, `maxMissingRate`. Все границы включительны."),
        t("Invalid rule names and unmeasured columns throw `TypeError` synchronously. Invalid bounds throw `RangeError`. A valid rule that fails appears in the report.",
          "Неизвестные правила и неизмеренные столбцы синхронно вызывают `TypeError`. Недопустимые границы вызывают `RangeError`. Нарушение корректного правила попадает в отчёт."),
      ],
    }),
  "Quality.Rules": describe("quality", "Quality.assess Quality.ColumnRules",
    "Table and column constraints. The profile determines the available column names.",
    "Ограничения таблицы и столбцов. Доступные имена столбцов определяются профилем."),
  "Quality.ColumnRules": describe("quality", "Quality.Rules Quality.Check",
    "Independent limits for one measured column. Omit a rule to skip it.",
    "Независимые ограничения для измеренного столбца. Пропущенное правило не проверяется."),
  "Quality.Check": describe("quality", "Quality.Report Quality.ColumnRules",
    "One evaluated rule. A rate with no denominator has an explicit `no-data` status.",
    "Результат одного правила. При отсутствии знаменателя проверка доли имеет отдельный статус `no-data`."),
  "Quality.Report": describe("quality", "Quality.assess Quality.Check Quality.enforce",
    "All checks and the subset that failed. A report contains counts and limits without source values.",
    "Все проверки и список нарушений. В отчёте есть счётчики и границы без значений из исходных строк."),
  "Quality.diff": describe("quality", "Quality.Difference Quality.IncompatibleProfiles Frame.withMaterialized Frame.groupBy",
    "Subtract earlier measures from later ones by name. No query runs and no row identities are inferred.",
    "Вычитает ранние показатели из поздних по именам. Не запускает запросы и не устанавливает соответствие между строками.", {
      forms: "Quality.diff(before, after)",
      notes: [t("The names, missing policy and scope must match. Field order can change. A change in the distinct count cannot tell you which keys collided. Group by the cleaned key and join back to stable row IDs.",
        "Имена, политика пропусков и область измерения должны совпадать. Порядок полей может измениться. По изменению числа разных значений нельзя узнать, какие ключи совпали. Сгруппируйте строки по очищенному ключу и соедините группы со строками, у которых есть устойчивые идентификаторы.")],
    }),
  "Quality.Difference": describe("quality", "Quality.diff Quality.ColumnProfile",
    "Signed changes in counts and fractions. A positive change in missing rate means more missing cells per row.",
    "Изменения счётчиков и долей со знаком. Положительное изменение доли пропусков означает, что они стали встречаться чаще."),
  "Quality.IncompatibleProfiles": describe("quality", "Quality.diff Quality.Profile",
    "A mismatch in measurement metadata. Inspect the reason and both settings before interpreting any changes.",
    "Несовпадение параметров измерений. Прежде чем оценивать изменения, проверьте причину и оба значения."),
  "Quality.enforce": describe("quality", "Quality.Report QualityRejected Frame.run",
    "Return an Effect that succeeds with `void` for a passing report or fails with `QualityRejected`. No services or reads are needed.",
    "Возвращает Effect с результатом `void` при успехе и ошибкой `QualityRejected` при нарушениях. Сервисы и чтение не нужны.", {
      forms: "yield* Quality.enforce(report)",
      notes: [t("Run it before opening a destination. To write the checked rows from a changing input, perform both steps inside the same materialized scope.",
        "Выполните проверку перед открытием приёмника. Если источник меняется, проверяйте и записывайте строки в одной области действия снимка.")],
    }),
  QualityRejected: describe("quality", "Quality.enforce Quality.Report Frame.DataViolation",
    "The application explicitly refused a measured result. The original report is attached.",
    "Приложение явно отклонило измеренный результат. Ошибка содержит исходный отчёт."),
}

const imports = `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"`
export const qualityPrograms = [
  example("Quality.profile Quality Quality.Profile Quality.ColumnProfile", `${imports}

const input = Frame.fromRows([{ sku: "A", fee: 0 }, { sku: "A", fee: null }])
const measured = input.pipe(Quality.profile("sku", "fee"))
const profile: Quality.Profile<"sku" | "fee"> = await Effect.runPromise(measured.pipe(Effect.provide(Frame.local)))
const sku: Quality.ColumnProfile = profile.columns.sku
console.log(JSON.stringify({ sku, missingFees: profile.columns.fee.missing }))`,
    { sku: { known: 2, missing: 0, missingRate: 0, distinctKnown: 1, duplicates: 1 }, missingFees: 1 }),
  example("Quality.assess Quality.Rules Quality.ColumnRules Quality.Check Quality.Report", `${imports}

const rows = Frame.fromRows<{ code: string }>([])
const profile = await Effect.runPromise(rows.pipe(Quality.profile("code"), Effect.provide(Frame.local)))
const code: Quality.ColumnRules = { maxMissingRate: 0.1 }
const rules: Quality.Rules<"code"> = { minRows: 1, columns: { code } }
const report: Quality.Report<"code"> = Quality.assess(profile, rules)
const checks: readonly Quality.Check<"code">[] = report.checks
console.log(JSON.stringify({ passed: report.passed, checks }))`, {
      passed: false,
      checks: [
        { rule: "minRows", status: "fail", actual: 0, expected: 1 },
        { rule: "maxMissingRate", column: "code", status: "no-data", actual: null, expected: 0.1 },
      ],
    }),
  example("Quality.diff Quality.Difference Quality.IncompatibleProfiles", `${imports}

const rows = Frame.fromRows([{ code: "A" }, { code: null }])
const measure = Quality.profile("code")
const run = Effect.gen(function*() {
  const before = yield* rows.pipe(measure)
  const after = yield* rows.pipe(Frame.requireValues("code"), measure)
  const change: Quality.Difference<"code"> | Quality.IncompatibleProfiles = Quality.diff(before, after)
  if (change._tag === "IncompatibleProfiles") return change.reason
  return { rows: change.rows, rate: change.columns.code.missingRate, unit: change.rateUnit }
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))`,
    { rows: -1, rate: -0.5, unit: "fraction" }),
  example("Quality.enforce QualityRejected", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality, QualityRejected } from "@foldy/quality"

const rows = Frame.fromRows([{ id: 1 }, { id: 1 }])
const profile = await Effect.runPromise(rows.pipe(Quality.profile("id"), Effect.provide(Frame.local)))
const report = Quality.assess(profile, { columns: { id: { unique: true } } })
const error: QualityRejected<"id"> = await Effect.runPromise(Effect.flip(Quality.enforce(report)))
console.log(JSON.stringify({ tag: error._tag, violations: error.report.violations }))`,
    { tag: "QualityRejected", violations: [{ rule: "unique", column: "id", status: "fail", actual: 1, expected: 0 }] }),
]
