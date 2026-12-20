import { t, type Text } from "../ideas.ts"
import type { Language } from "../routes.ts"
import { references, type Reference } from "./catalog.ts"

const categories = [
  ["inputs", "Sources and query shape", "Источники и форма запроса", "Frame Frame.fromRows Frame.fromEffect Frame.fromStream Frame.fromValues Frame.vary Frame.Filter Frame.where Frame.select Frame.derive Frame.update Frame.requireValues"],
  ["rows", "Order and select rows", "Порядок и отбор строк", "Frame.orderBy Frame.limit Frame.slice Frame.takeAt Frame.indexBy Frame.distinct Frame.dropDuplicates Frame.window"],
  ["combine", "Combine and reshape", "Соединение и изменение формы", "Frame.join Frame.concat Frame.diff Frame.pivot Frame.unpivot"],
  ["expressions", "Expressions", "Выражения", "Frame.literal Frame.ifElse Frame.ratio Frame.withArithmetic expr.*"],
  ["prepare", "Text, magnitude and dates", "Текст, модуль и даты", "Text Text.* Num Num.* Time Time.*"],
  ["aggregates", "Groups and series", "Группы и серии", "Frame.groupBy Frame.summarize Frame.count Frame.countWhere Frame.nUnique Frame.share Frame.sum Frame.mean Frame.variance Frame.stdDev Frame.covariance Frame.correlation Frame.min Frame.max Frame.weightedMean Frame.series Frame.quantile"],
  ["field", "Field optics", "Оптики полей", "Frame.field field.* selection.*"],
  ["execute", "Execution and snapshots", "Выполнение и снимки", "Frame.explain Frame.check Frame.collect Frame.preview Frame.stream Frame.run Frame.write Frame.fileTarget Frame.materialize Frame.withMaterialized Frame.local Frame.Executor Frame.Executor.*"],
  ["read", "Read", "Чтение", "Source Source.* isLocalFilePath"],
  ["write", "Write", "Запись", "Destination Destination.* FileWriter FileWriter.*"],
  ["parquet", "Parquet", "Parquet", "Parquet Parquet.*"],
  ["samples", "Samples and estimates", "Выборки и оценки", "Stats Stats.describe Stats.empirical Stats.fitDistribution Stats.histogram Stats.bootstrapMean Stats.correlation Stats.correlationMatrix Stats.covarianceMatrix Stats.autocorrelation"],
  ["tests", "Hypothesis tests", "Проверка гипотез", "Stats.tTest Stats.pairedTTest Stats.independentTTest Stats.binomialTest Stats.chiSquareTest Stats.fisherExact Stats.mannWhitney Stats.wilcoxon Stats.anova Stats.kruskalWallis Stats.jarqueBera Stats.kolmogorovSmirnov Stats.adjustPValues"],
  ["quality", "Data quality", "Качество данных", "Quality Quality.profile Quality.assess Quality.diff Quality.enforce"],
  ["models", "Models and diagnostics", "Модели и диагностика", "Stats.Ols Stats.Glm Stats.Pca Stats.fit Stats.ols Stats.glm Stats.olsInfluence Stats.contrast Stats.wald Stats.estimate Stats.predict Stats.pca Stats.project"],
  ["distribution", "Probability distributions", "Распределения вероятностей", "Distribution Distribution.* law.*"],
  ["forecast", "Time series", "Временные ряды", "Forecast Forecast.*"],
] as const

export const moduleId = (name: string) => name.slice("@foldy/".length).replaceAll("/", "-")
const order = ["frame", "frame/selection", "io", "io/files", "io/node", "polars", "quality", "stats", "forecast", "frame/adapter", "stats/adapter"]
export const modules = order.map(id => {
  const name = "@foldy/" + id
  const slug = moduleId(name)
  const symbols = references.filter(r => r.module === name)
  const items = new Set(symbols)
  const groups: { title: Text; names: Reference[]; key: string }[] = []
  function add(key: string, title: Text, entries: Reference[]) {
    if (!entries.length) return
    groups.push({ title, key, names: entries })
    for (const entry of entries) items.delete(entry)
  }
  for (const [key, en, ru, pattern] of categories) {
    add(key, t(en, ru), pattern.split(" ").flatMap(token => [...items].filter(item =>
      token.endsWith("*") ? item.name.startsWith(token.slice(0, -1)) : item.name === token)))
  }
  const rest = [...items].sort((a, b) => a.name.localeCompare(b.name, "en"))
  add("values", t("Operations", "Операции"), rest.filter(r => r.kind !== "type" && r.kind !== "class"))
  add("classes", t(id.endsWith("adapter") ? "Classes" : "Errors", id.endsWith("adapter") ? "Классы" : "Ошибки"), rest.filter(r => r.kind === "class"))
  add("types", t("Types", "Типы"), rest.filter(r => r.kind === "type"))
  // Show import bindings once. Nested methods travel with their parent.
  const bindings = references.flatMap(ref => ref.aliases.filter(a => a.module === name && a.name === a.binding)
    .map(a => ({ name: a.name, path: ref.path, access: a.access, canonical: ref.name })))
  const aliases = (["value", "type", "typeof"] as const).flatMap(access => {
    const names = bindings.filter(a => a.access === access).sort((a, b) => a.name.localeCompare(b.name, "en"))
    const label = access === "value" ? t("Values", "Значения")
      : access === "type" ? t("Types", "Типы")
      : t("Type queries only (typeof)", "Только запросы типа (typeof)")
    return names.length ? [{ access, names, label }] : []
  })
  return { name, slug, groups, symbols, aliases }
}).filter(m => m.symbols.length || m.aliases.length)

export function moduleHeadings(lang: Language) {
  return [
    ...modules.map(m => ({ slug: m.slug, text: m.name, translation: m.slug })),
    { slug: "tables", text: lang === "en" ? "Comparison tables" : "Сравнительные таблицы", translation: "tables" },
  ]
}
