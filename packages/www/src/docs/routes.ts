export const project = {
  name: "Foldy",
  tagline: "Foldy — effective data science",
  description: {
    en: "Foldy is a set of TypeScript libraries built on Effect. Write typed queries over CSV and Parquet, test hypotheses and forecast demand.",
    ru: "Foldy — библиотеки для анализа данных на TypeScript и Effect. Пишите типизированные запросы к CSV и Parquet, проверяйте гипотезы и прогнозируйте спрос.",
  },
  stability: {
    en: "All Foldy packages are experimental and unstable until 1.0.0. APIs and behavior may change at any time without notice.",
    ru: "До версии 1.0.0 все пакеты Foldy экспериментальны и нестабильны. API и поведение могут измениться в любой момент без предупреждения.",
  },
  release: {
    en: "All Foldy libraries share one version. We use 0.0.* for local builds. The first npm release will be 0.1.0.",
    ru: "У всех библиотек Foldy общая версия. Серия 0.0.* предназначена для локальных сборок. В npm первой выйдет версия 0.1.0.",
  },
  scope: "@foldy",
  repo: "avytheone/foldy",
  origin: "https://avytheone.github.io",
} as const

export const base = "/" + project.repo.split("/")[1] + "/"
export const github = "https://github.com/" + project.repo
export const languages = ["en", "ru"] as const
export type Language = typeof languages[number]
export const alternate = (lang: Language) => lang === "en" ? "ru" : "en"
export const pathFor = (lang: Language, page = "") => [lang === "ru" ? "ru" : "", page].filter(Boolean).join("/")
export const url = (lang: Language, page = "") => {
  const path = pathFor(lang, page)
  return base + (path ? path + "/" : "")
}
export const guidePath = (slug: string) => "docs/" + slug
export const examplePath = (pkg: string, name: string) => "docs/examples/" + pkg + "/" + name

export const sections = {
  start: { en: "Get started", ru: "Первые шаги", path: "docs/start" },
  concepts: { en: "Concepts", ru: "Концепции", path: "docs/concepts" },
  guides: { en: "Guides", ru: "Руководства", path: "docs/guides" },
  learn: { en: "Learn · Side B", ru: "Курс Side B", path: "docs/side-b" },
  reference: { en: "API reference", ru: "Справочник API", path: "docs/reference" },
  examples: { en: "Examples", ru: "Примеры", path: "docs/examples" },
} as const
export type Section = keyof typeof sections
export const libraries = ["frame", "io", "polars", "quality", "stats", "forecast"] as const
export type Library = typeof libraries[number]

export const parts = {
  orders: { en: "The first order", ru: "Первый заказ" },
  closing: { en: "Closing the till", ru: "Закрытие кассы" },
  trial: { en: "The listening booth", ru: "Кабина прослушивания" },
  models: { en: "Predict a shift", ru: "Прогноз на смену" },
  series: { en: "Plan the next week", ru: "Планы на неделю" },
} as const
export type Part = keyof typeof parts

export const topics = {
  frames: { section: "concepts", en: "The shape of a query", ru: "Устройство запроса" },
  runtime: { section: "concepts", en: "Running a plan", ru: "Выполнение плана" },
  analysis: { section: "concepts", en: "From data to a decision", ru: "От данных к решению" },
  connections: { section: "concepts", en: "Working across systems", ru: "Связь с другими системами" },
  ingest: { section: "guides", en: "Read and validate", ru: "Чтение и проверка" },
  prepare: { section: "guides", en: "Transform and compare", ru: "Преобразования и сравнение" },
  storage: { section: "guides", en: "Scale and export", ru: "Объём данных и выгрузка" },
  model: { section: "guides", en: "Analyze and predict", ru: "Анализ и прогноз" },
  application: { section: "guides", en: "Integrate and troubleshoot", ru: "Интеграция и диагностика" },
} as const
export type Topic = keyof typeof topics
export const topicIds = Object.keys(topics) as Topic[]
export function topicHeadings(section: Section, lang: Language) {
  return topicIds.filter(id => topics[id].section === section).map(id => ({
    slug: id, text: topics[id][lang], translation: id,
  }))
}

function guide(section: Section, slug: string, pkg: Library = "frame", part?: Part, topic?: Topic) {
  const filename = slug === pkg ? "README" : slug
  const source = (lang: Language) => pkg + "/docs/" + (lang === "ru" ? "ru/" : "") + filename + ".md"
  return { section, slug, pkg, part, topic, source, path: guidePath(slug) }
}
const lesson = (part: Part, slug: string, pkg?: Library) => guide("learn", slug, pkg, part)

const article = (topic: Topic, slug: string, pkg?: Library) =>
  guide(topics[topic].section, slug, pkg, undefined, topic)

export const guides = [
  guide("start", "start"),

  article("frames", "why-foldy"),
  article("frames", "thinking-in-frames"),
  article("frames", "rows-and-schemas"),
  article("frames", "expressions"),
  article("frames", "query-shape"),
  article("frames", "type-inference"),

  article("runtime", "execution-model"),
  article("runtime", "effect-and-errors"),
  article("runtime", "streams-and-snapshots"),

  article("analysis", "statistical-computations", "stats"),
  article("analysis", "statistical-models", "stats"),
  article("analysis", "reactive-lifecycle"),

  article("connections", "extensions"),
  article("connections", "other-dataframes"),

  article("ingest", "csv", "io"),
  article("ingest", "io", "io"),
  article("ingest", "validate-input"),
  article("ingest", "missing-values"),

  article("prepare", "transform-rows"),
  article("prepare", "group-report"),
  article("prepare", "quality", "quality"),
  article("prepare", "join-tables"),
  article("prepare", "csv-report", "io"),
  article("prepare", "compare-snapshots"),
  article("prepare", "reuse-transform"),

  article("storage", "large-inputs"),
  article("storage", "destinations", "io"),
  article("storage", "parquet", "io"),
  article("storage", "polars", "polars"),
  article("storage", "source-parity", "stats"),

  article("model", "describe-sample", "stats"),
  article("model", "fit-and-save", "stats"),
  article("model", "evaluate-forecast", "forecast"),

  article("application", "layers"),
  article("application", "reactivity"),
  article("application", "adapters"),
  article("application", "troubleshooting"),

  guide("learn", "side-b"),
  lesson("orders", "order"),
  lesson("orders", "queries"),
  lesson("orders", "optics"),
  lesson("orders", "combine"),
  lesson("orders", "catalog-quality", "quality"),
  lesson("orders", "outer-reconciliation"),
  lesson("orders", "prices-at-sale", "quality"),
  lesson("orders", "arithmetic"),
  lesson("closing", "aggregation"),
  lesson("closing", "window"),
  lesson("closing", "reshape"),
  lesson("closing", "results"),
  lesson("closing", "execution"),
  lesson("trial", "stats", "stats"),
  lesson("trial", "mean-tests", "stats"),
  lesson("trial", "distributions", "stats"),
  lesson("trial", "groups-and-ranks", "stats"),
  lesson("trial", "proportions", "stats"),
  lesson("trial", "correlation", "stats"),
  lesson("trial", "resampling", "stats"),
  lesson("models", "models", "stats"),
  lesson("models", "regression", "stats"),
  lesson("models", "generalized-models", "stats"),
  lesson("models", "diagnostics", "stats"),
  lesson("series", "forecast", "forecast"),
  lesson("series", "smoothing", "forecast"),
  lesson("series", "arima", "forecast"),
  lesson("series", "backtesting", "forecast"),

  guide("reference", "api"),
  guide("reference", "stats-api", "stats"),
  guide("reference", "forecast-api", "forecast"),
]

export const sectionIds = Object.keys(sections) as Section[]
export const partIds = Object.keys(parts) as Part[]
export const directories = ["concepts", "guides", "reference"] as const
export function sectionOf(path: string) {
  if (path.startsWith("docs/examples")) return "examples"
  if (path.startsWith("docs/reference/")) return "reference"
  return sectionIds.find(id => sections[id].path === path) ?? guides.find(g => g.path === path)?.section
}
export const markdownUrl = (lang: Language, path: string) => base + pathFor(lang, path || "index") + ".md"
