import { project, type Library } from "./routes.ts"
const t = (en: string, ru: string) => ({ en, ru })

export const packages = [
  {
    pkg: "frame", guide: "thinking-in-frames", example: "frame/window",
    activity: t("Window functions", "Оконные функции"),
    intro: t("Build typed queries. Join tables, compare snapshots and stream the result.",
      "Составляйте типизированные запросы, соединяйте таблицы, сравнивайте снимки и читайте результат потоком."),
  },
  {
    pkg: "io", guide: "io", example: "io/convert",
    activity: t("Convert a file", "Конвертация файлов"),
    intro: t("Validate CSV and JSON Lines with Effect Schema. Declare Parquet inputs and outputs.",
      "Проверяйте CSV и JSON Lines с помощью Effect Schema. Описывайте чтение и запись Parquet."),
  },
  {
    pkg: "polars", guide: "polars", example: "polars/write-parquet",
    activity: t("Write Parquet", "Запись Parquet"),
    intro: t("Run supported queries on local Parquet files with the native Polars engine.",
      "Выполняйте поддерживаемые запросы к локальным файлам Parquet на движке Polars."),
  },
  {
    pkg: "quality", guide: "quality", example: "quality/catalog",
    activity: t("Check a catalog", "Проверка каталога"),
    intro: t("Count missing values and duplicates. Compare profiles and decide whether to accept a batch.",
      "Считайте пропуски и повторы, сравнивайте профили и задавайте правила приёмки данных."),
  },
  {
    pkg: "stats", guide: "statistical-computations", example: "stats/holdout",
    activity: t("Check a model", "Проверка модели"),
    intro: t("Summarize samples, test hypotheses, estimate intervals and fit regression models.",
      "Описывайте выборки, проверяйте гипотезы, вычисляйте доверительные интервалы и стройте модели регрессии."),
  },
  {
    pkg: "forecast", guide: "evaluate-forecast", example: "forecast/backtest",
    activity: t("Compare forecasts", "Сравнение прогнозов"),
    intro: t("Forecast regular time series. Compare nine methods on past observations.",
      "Стройте прогнозы для регулярных временных рядов. Сравнивайте девять методов на прошлых данных."),
  },
] as const satisfies readonly {
  pkg: Library
  guide: string
  example: string
  activity: ReturnType<typeof t>
  intro: ReturnType<typeof t>
}[]

export const setup = [
  "npm init --yes",
  "npm pkg set type=module",
  `npm install --save-exact effect@4.2.1 @foldy/frame@${project.version}`,
  `npm install --save-exact @foldy/stats@${project.version} @foldy/forecast@${project.version}`,
].join("\n")
