export const project = {
  name: "Foldy",
  tagline: "Foldy — effective data science",
  description: {
    en: "An open ecosystem for data engineering, scientific computing, and decision making. Built on Effect, designed for humans and AI agents.",
    ru: "Открытая экосистема для инженерии данных, научных вычислений и принятия решений. На базе Effect, для людей и ИИ-агентов.",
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
  learn: { en: "First steps", ru: "Первые шаги" },
  query: { en: "Working with rows", ru: "Работа со строками" },
  runtime: { en: "Effect & execution", ru: "Выполнение в Effect" },
  files: { en: "Files & streams", ru: "Файлы и потоки" },
  analysis: { en: "Statistics", ru: "Статистика" },
  models: { en: "Statistical models", ru: "Статистические модели" },
  forecasting: { en: "Time series", ru: "Временные ряды" },
  reference: { en: "Reference", ru: "Справочник" },
} as const
export type Section = keyof typeof sections
export const libraries = ["frame", "io", "polars", "stats", "forecast"] as const
export type Library = typeof libraries[number]

function guide(section: Section, slug: string, pkg: Library = "frame") {
  const filename = slug === pkg ? "README" : slug
  const source = (lang: Language) => pkg + "/docs/" + (lang === "ru" ? "ru/" : "") + filename + ".md"
  return { section, slug, pkg, source, path: guidePath(slug) }
}

export const guides = [
  guide("learn", "side-b"),
  guide("learn", "start"),
  guide("learn", "order"),
  guide("query", "queries"),
  guide("query", "optics"),
  guide("query", "aggregation"),
  guide("query", "combine"),
  guide("query", "window"),
  guide("query", "reshape"),
  guide("query", "arithmetic"),
  guide("runtime", "results"),
  guide("runtime", "execution"),
  guide("runtime", "layers"),
  guide("runtime", "reactivity"),
  guide("runtime", "adapters"),
  guide("files", "io", "io"),
  guide("files", "csv", "io"),
  guide("files", "destinations", "io"),
  guide("files", "parquet", "io"),
  guide("files", "polars", "polars"),
  guide("analysis", "stats", "stats"),
  guide("analysis", "distributions", "stats"),
  guide("analysis", "mean-tests", "stats"),
  guide("analysis", "groups-and-ranks", "stats"),
  guide("analysis", "proportions", "stats"),
  guide("analysis", "correlation", "stats"),
  guide("analysis", "resampling", "stats"),
  guide("analysis", "source-parity", "stats"),
  guide("models", "models", "stats"),
  guide("models", "regression", "stats"),
  guide("models", "generalized-models", "stats"),
  guide("models", "diagnostics", "stats"),
  guide("forecasting", "forecast", "forecast"),
  guide("forecasting", "smoothing", "forecast"),
  guide("forecasting", "arima", "forecast"),
  guide("forecasting", "backtesting", "forecast"),
  guide("reference", "api"),
  guide("reference", "stats-api", "stats"),
  guide("reference", "forecast-api", "forecast"),
]
