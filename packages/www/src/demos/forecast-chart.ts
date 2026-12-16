import type { Language } from "../docs/routes.ts"

export const methods = {
  mean: ["Mean", "Среднее"],
  naive: ["Naive", "Последний день"],
  drift: ["Drift", "Дрейф"],
  movingAverage: ["7-day average", "Среднее за 7 дней"],
  seasonalNaive: ["Last week", "Прошлая неделя"],
  ses: ["Simple smoothing", "Сглаживание"],
  holt: ["Damped Holt", "Хольт с затуханием"],
  holtWinters: ["Holt–Winters", "Хольт — Уинтерс"],
  arima: ["ARIMA(1,1,1)", "ARIMA(1,1,1)"],
} as const

export const methodName = (name: string, lang: Language) => methods[name as keyof typeof methods][lang === "en" ? 0 : 1]
export const number = (value: number, lang: Language) =>
  value.toFixed(2).replace("-0.00", "0.00").replace(".", lang === "en" ? "." : ",")
export const x = (i: number) => 38 + i * 24
export const y = (v: number) => +(224 - 16 * v).toFixed(2)
export const first = 5
export const start = 11

export interface Replay {
  weeks: number[][]
  models: Array<{ name: string; paths: Array<{ daily: number[]; prediction: number; lower: number; upper: number }> }>
}

export function chart(data: Replay, index: number, week: number, reveal: boolean, lang: Language) {
  const { name, paths } = data.models[index]!
  const { daily, prediction, lower, upper } = paths[week - first]!
  const history = data.weeks.slice(week - 3, week - 1).flat()
  const actual = reveal ? data.weeks[week - 1] : undefined
  const mae = actual && daily.reduce((s, v, j) => s + Math.abs(v - actual[j]!), 0) / 7
  const format = (v: number) => number(v, lang)
  const weekdays = lang === "en" ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]
  const line = (values: number[], offset: number, connect = false) => {
    const points = values.map((v, j) => ({ x: x(j + offset), y: y(v) }))
    const path = points.map(p => p.x + "," + p.y)
    if (connect) path.unshift(x(offset - 1) + "," + y(history.at(-1)!))
    return { points, path: path.join(" ") }
  }
  const dates = [week - 2, week - 1, week].map(n => (lang === "en" ? "Week " : "Неделя ") + n)
  return {
    dates, title: methodName(name, lang), past: line(history, 0), future: line(daily, history.length, true),
    observed: line(actual ?? [], history.length), visible: !!actual, available: !!data.weeks[week - 1],
    prediction: format(prediction), range: format(lower) + " – " + format(upper),
    sales: actual ? String(actual.reduce((s, v) => s + v, 0)) : "—",
    mae: mae === undefined ? "—" : format(mae),
    days: daily.map((point, i) => {
      const sold = actual?.[i]
      const error = sold === undefined ? "—" : format(sold - point)
      return [weekdays[i]!, format(point), sold === undefined ? "—" : String(sold), error]
    }),
    description: dates[2] + ". " + (lang === "en" ? "Forecast" : "Прогноз") + " " + daily.map(format).join(" · ")
      + (actual ? ". " + (lang === "en" ? "Actual" : "Продажи") + " " + actual.join(" · ") : ""),
  }
}
