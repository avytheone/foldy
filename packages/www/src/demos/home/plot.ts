import type { Language } from "../../docs/routes.ts"
import { latency } from "../latency.ts"
import { readings } from "./readings.ts"
import { formatReading, result, type Scene, type Reading } from "./gallery.ts"

// The slider track spans the first and last sample, independent of display size.
export const dayX = (day: number) => 20 + day * 14
export const responseX = (ms: number) => 20 + (ms - latency.from) * 470 / (latency.to - latency.from)
export const scales = {
  traffic: { start: 22, end: 482, ticks: [0, 4, 8, 12, 16, 20, 23] },
  response: { start: responseX(100), end: responseX(300), ticks: [100, 150, 200, 250, 300] },
  model: { start: 20, end: 460, ticks: [100, 200, 300, 400, 500] },
  forecast: { start: dayX(25), end: dayX(38), ticks: [1, 7, 14] },
}
export const round = (n: number) => +n.toFixed(2)
export const baseline = 369
export const delayY = (ms: number) => round(baseline - ms * .69)
export const orderY = (n: number) => round(baseline - n * 2)

interface Sample {
  x: number
  y?: number
  input: number
  value: string
  code: string
  range?: string
  knob: string
  unit: string
  days?: number[]
}

export const dailyVisits = (hour: number) => readings.traffic.filter(row => row.hour === hour).map(row => row.count)

export function sample(scene: Scene, r: Reading, index: number, lang: Language): Sample {
  const en = lang === "en"
  const { start, end } = scales[scene.key]
  const x = round(start + (end - start) * index / (scene.values.length - 1))
  const value = formatReading(scene, r, lang)
  const code = JSON.stringify(result(r))
  const input = r.input
  const ms = en ? " ms" : " мс"
  const props = { x, input, value, code }
  const plural = new Intl.PluralRules(lang).select(r.result)
  switch (scene.key) {
    case "traffic": {
      const hour = input + ":00–" + (input + 1) + ":00"
      const days = dailyVisits(input)
      const unit = en ? "visits" : plural === "one" ? "визит" : plural === "few" ? "визита" : "визитов"
      return { ...props, knob: hour, unit, range: hour, days }
    }
    case "response":
      return {
        ...props, knob: input + ms, y: round(baseline - latency.thresholds[index]!.height),
        unit: (en ? "over " : "дольше ") + input + ms,
      }
    case "model": return {
      ...props, knob: input + (en ? " kB" : " КБ"), unit: en ? "on average" : "в среднем",
      y: delayY(readings.surface[4]![index]!.ms) - 48,
    }
    case "forecast": {
      const point = readings.future[index]!
      return {
        ...props, knob: (en ? "Day +" : "День +") + input,
        unit: en ? "orders" : plural === "one" ? "заказ" : plural === "few" ? "заказа" : "заказов", y: orderY(point.prediction),
        range: "80% · ≈" + Math.round(point.lower!) + "–" + Math.round(point.upper!),
      }
    }
  }
}

export function chartInfo(key: Scene["key"], lang: Language) {
  const en = lang === "en"
  const ms = en ? "ms" : "мс"
  const kb = en ? "kB" : "КБ"
  switch (key) {
    case "traffic": return {
      title: en ? "Site visits" : "Визиты на сайт",
      caption: en ? "7 days × 24 hours" : "7 дней × 24 часа",
      input: en ? "Hour of day" : "Час суток", axis: en ? "h" : "ч",
      description: en ? "Each column is the number of visits in one hour. Orange marks the same hour on each day."
        : "Столбик показывает число визитов за час. Оранжевым выделен один и тот же час в каждом дне.",
    }
    case "response": return {
      title: en ? "Response time" : "Время ответа",
      caption: "μ = " + latency.mean + " " + ms + "\nσ = " + latency.stdDev + " " + ms,
      input: en ? "Response time threshold in milliseconds" : "Порог времени ответа в миллисекундах", axis: ms,
      description: en ? "The orange tail is the probability of exceeding the threshold in a normal distribution."
        : "Оранжевый хвост нормального распределения показывает вероятность превысить порог.",
    }
    case "model": return {
      title: en ? "Transfer time" : "Время передачи",
      caption: en ? "5 clients" : "5 клиентов",
      input: en ? "File size in kilobytes" : "Размер файла в килобайтах", axis: kb,
      description: en ? "The surface estimates mean transfer time from file size and number of clients. Orange marks five clients."
        : "Поверхность показывает среднее время передачи в зависимости от размера файла и числа клиентов. Срез сделан для пяти клиентов.",
    }
    case "forecast": return {
      title: en ? "Daily orders" : "Заказы по дням",
      caption: en ? "25 days of history" : "История за 25 дней",
      input: en ? "Days ahead" : "Дней вперёд", axis: "",
      description: en ? "The blue series shows the observations. The fan shows the 80% prediction intervals for the next 14 days."
        : "Синим показаны наблюдения. Веер показывает 80%-е прогнозные интервалы на следующие 14 дней.",
    }
  }
}
