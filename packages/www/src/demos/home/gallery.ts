import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { workspace } from "../../docs/reference/extract.ts"
import type { Language } from "../../docs/routes.ts"
import { readings } from "./readings.ts"

const t = (en: string, ru: string) => ({ en, ru })

const scenes = [
  {
    key: "traffic", title: t("Queries", "Запросы"),
    output: t("Visits", "Визиты"),
    argument: "hour", initial: 18, values: readings.totals,
    method: "byHour", api: "Frame.where", path: "group-report",
    guide: t("Group and summarize rows", "Как группировать строки"),
    heading: t("How many visits in that hour?", "Сколько визитов за этот час?"),
    intro: t("Each bar covers one hour on one day. Choose an hour to add up the seven readings marked by dots, one for each day of the week.",
      "Каждый столбик показывает визиты за час в один из дней недели. Выберите час, и Foldy сложит семь значений, отмеченных точками."),
    detail: t("`where` keeps 7 of 168 rows. After `summarize`, TypeScript sees only `visits: number | null`. Try `hour = 24` in the copied program. No rows match, so `sum` returns `null`.",
      "Фильтр `where` оставляет 7 из 168 строк. После `summarize` TypeScript видит только `visits: number | null`. Задайте в коде `hour = 24`. Выборка будет пустой, и `sum` вернёт `null`."),
    run: "const [total] = await Effect.runPromise(byHour(hour))\nconsole.log(total?.visits)",
  },
  {
    key: "response", title: t("Statistics", "Статистика"),
    output: t("Probability, %", "Вероятность, %"),
    argument: "ms", initial: 225, values: readings.risk,
    method: "latency.survival", api: "Distribution.normal", path: "distributions",
    guide: t("Explore distributions", "Как устроены распределения"),
    heading: t("How often is a response late?", "Как часто ответ опаздывает?"),
    intro: t("Suppose response times follow a normal distribution with mean 200 ms and standard deviation 30 ms. The shaded tail gives the probability of exceeding your limit.",
      "Предположим, время ответа распределено нормально, со средним 200 мс и стандартным отклонением 30 мс. Заштрихованная площадь показывает вероятность превысить выбранный порог."),
    detail: t("The front curve determines the result. The curves behind it have less spread. The calculation includes the entire tail, even beyond the edge of the plot.",
      "Для расчёта берём переднюю кривую. У остальных меньше разброс. В вероятность входит весь хвост, в том числе за краем графика."),
    run: "const probability = latency.survival(ms)\nconsole.log(Number((100 * probability).toFixed(2)))",
  },
  {
    key: "model", title: t("Models", "Модели"),
    output: t("Mean time, ms", "Среднее время, мс"),
    argument: "kb", initial: 360, values: readings.delays,
    method: "estimate", api: "Stats.ols", path: "fit-and-save",
    guide: t("Fit and save a model", "Как сохранить модель"),
    heading: t("How long will a transfer take?", "Сколько займёт передача?"),
    intro: t("The dots show nine measurements. The orange line estimates mean transfer time with five clients connected. Choose a file size to move the diamond.",
      "Точки — девять замеров. Оранжевая линия показывает оценку среднего времени передачи для пяти клиентов. Выберите размер файла, чтобы переместить ромб по линии."),
    detail: t("The second predictor multiplies size by the number of clients. That lets the time per extra kilobyte vary with load. An individual transfer can take longer than the estimated mean.",
      "Второй признак — произведение размера на число клиентов. Так модель учитывает, что время на дополнительный килобайт зависит от нагрузки. Отдельная передача может занять больше времени, чем в среднем."),
    run: "const point = await Effect.runPromise(estimate(kb, 5))\nconsole.log(Math.round(point.estimate))",
  },
  {
    key: "forecast", title: t("Forecasts", "Прогнозы"),
    output: t("Orders [estimate, low, high]", "Заказы [прогноз, границы]"),
    argument: "horizon", initial: 7, values: readings.predictions,
    method: "predict", api: "Forecast.Drift", path: "evaluate-forecast",
    guide: t("Test a forecast on past days", "Как проверить прогноз на истории"),
    heading: t("How many orders should we expect?", "Сколько заказов ждать?"),
    intro: t("Start with 25 daily order counts. Drift extends the average daily change from the last observation. Choose a day ahead to see the estimate and its 80% prediction interval.",
      "Есть данные о заказах за 25 дней. Модель Drift начинает с последнего значения и на каждом шаге прибавляет среднее изменение за день. Выберите день в будущем, чтобы увидеть оценку и 80%-й прогнозный интервал."),
    detail: t("The output gives the forecast and both bounds for one day, rounded for display. Check coverage on past data with the original `lower` and `upper`.",
      "Для наглядности мы округлили прогноз на один день и обе границы интервала. Чтобы проверить покрытие на прошлых данных, берите исходные `lower` и `upper`."),
    run: "const days = await Effect.runPromise(predict(horizon))\nconst { prediction, lower, upper } = days[horizon - 1]!\nconsole.log([prediction, lower, upper].map(\n  n => n === null ? null : Math.round(n),\n))",
  },
] as const

export type Scene = (typeof scenes)[number]
export type Reading = Scene["values"][number]
export function result(value: Reading) {
  return "lower" in value ? [value.result, value.lower, value.upper] : value.result
}

// Only the last call changes with the probe. Check the complete, independent
// programs that people copy, including their imports and output, in check:examples.
export const gallery = scenes.map(scene => {
  const source = readFileSync(resolve(workspace, "www/src/demos/home/" + scene.key + ".ts"), "utf8")
    .replace(/^export /gm, "").trimEnd()
  const code = (input: number) => source + "\n\nconst " + scene.argument + " = " + input + "\n" + scene.run
  const start = scene.values.find(t => t.input === scene.initial)!
  return { ...scene, code, start }
})

export function formatReading(scene: Scene, value: Reading, lang: Language) {
  const en = lang === "en"
  switch (scene.key) {
    case "traffic": return value.result.toLocaleString(lang)
    case "response": return (value.result / 100).toLocaleString(lang, {
      style: "percent", maximumFractionDigits: 2, minimumFractionDigits: 2,
    })
    case "model": return value.result + (en ? " ms" : " мс")
    case "forecast": return String(value.result)
  }
}
