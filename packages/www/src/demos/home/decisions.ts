import type { Language } from "../../docs/routes.ts"
import { stock, tests, weeks } from "../stats-data.ts"
import { ranking } from "../forecast-data.ts"

export function decisions(lang: Language) {
  const en = lang === "en"
  const number = (n: number) => n.toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const plan = stock.plans.find(p => p.stock === 8)!
  const risk = plan.stockout.toLocaleString(lang, { style: "percent", maximumFractionDigits: 1 })
  const diff = tests[0]!
  const gainX = (v: number) => 32 + (v + 2) * 47
  const gains = weeks.flatMap(w => w.gain === null ? [] : [w.gain])
  const daily = ranking.reduce((a, b) => a.mae < b.mae ? a : b)
  const weekly = ranking.reduce((a, b) => a.weeklyMae < b.weeklyMae ? a : b)
  const names = { arima: "ARIMA", holtWinters: "Holt–Winters" }
  function display(name: string) {
    if (name !== "arima" && name !== "holtWinters") throw new Error("Review the example ranking")
    return names[name]
  }
  const scores = [
    { title: en ? "Day" : "День", measure: "mae" },
    { title: en ? "Week" : "Неделя", measure: "weeklyMae" },
  ] as const
  const items = [
    {
      key: "stock", heading: en ? "Will eight be enough?" : "Хватит ли восьми?",
      body: en ? `Suppose demand follows a Poisson distribution with an average of ${plan.rate} copies per shift. With ${plan.stock} in stock, the chance of more orders than copies is ${risk}.`
        : `В среднем за смену спрашивают ${plan.rate} пластинок. При запасе в ${plan.stock} штук и пуассоновском спросе риск дефицита — ${risk}.`,
      label: en ? "Choose a stock level" : "Подобрать запас", path: "distributions",
    },
    {
      key: "pairs", heading: en ? "Replace a shelf?" : "Убрать полку?",
      body: en ? `A permanent listening booth would cost two sales per shift in shelf space. In ${diff.n} pairs of shifts the trial booth gained ${diff.estimate} on average. The 95% confidence interval of ${number(diff.lower)} to ${number(diff.upper)} spans the break-even point.`
        : `Чтобы заменить полку, кабина прослушивания должна добавить больше двух продаж за смену. По ${diff.n} парам смен прирост в среднем равен двум. 95%-й доверительный интервал от ${number(diff.lower)} до ${number(diff.upper)} включает порог.`,
      label: en ? "Test a different target" : "Изменить порог окупаемости", path: "mean-tests",
    },
    {
      key: "errors", heading: en ? "Which forecast wins?" : "Какой прогноз точнее?",
      body: en ? `Compare ${ranking.length} models on the same seven weeks. ${display(daily.name)} has the lowest mean absolute error per day. For weekly totals, ${display(weekly.name)} wins. Pick the metric that matches the order you place.`
        : `На семи неделях проверили девять моделей. По дням наименьшая средняя абсолютная ошибка у ${display(daily.name)}, по недельным суммам — у ${display(weekly.name)}. Для закупки на неделю важна сумма.`,
      label: en ? "Replay past orders" : "Сравнить на прошлых заказах", path: "backtesting",
    },
  ] as const
  return { items, gainX, gains, daily, weekly, scores, display, number, plan, diff, risk }
}
