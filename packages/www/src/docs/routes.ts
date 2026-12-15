export const project = {
  name: "Foldy",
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
  analysis: { en: "Analysis", ru: "Анализ" },
  reference: { en: "Reference", ru: "Справочник" },
} as const
export type Section = keyof typeof sections
export type Library = "frame" | "io" | "polars" | "stats"

function guide(section: Section, slug: string, pkg: Library = "frame") {
  const filename = slug === pkg ? "README" : slug
  const source = (lang: Language) => pkg + "/docs/" + (lang === "ru" ? "ru/" : "") + filename + ".md"
  return { section, slug, pkg, source, path: guidePath(slug) }
}

export const guides = [
  guide("learn", "start"),
  guide("learn", "order"),
  guide("query", "queries"),
  guide("query", "aggregation"),
  guide("query", "combine"),
  guide("query", "window"),
  guide("query", "reshape"),
  guide("query", "arithmetic"),
  guide("runtime", "results"),
  guide("runtime", "execution"),
  guide("runtime", "layers"),
  guide("runtime", "adapters"),
  guide("files", "io", "io"),
  guide("files", "csv", "io"),
  guide("files", "destinations", "io"),
  guide("files", "polars", "polars"),
  guide("analysis", "stats", "stats"),
  guide("analysis", "source-parity", "stats"),
  guide("reference", "api"),
]
