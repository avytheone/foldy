import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { load, serve, train } from "../../../stats/examples/sales.ts"
import type { Language } from "../docs/routes.ts"

// Replay the same two shifts as the downloadable example after a JSON round trip.
export const restored = await Effect.runPromise(Effect.gen(function*() {
  const json = yield* train
  return yield* serve.pipe(Effect.provide(load(json)))
}).pipe(Effect.provide(Frame.local)))

export function savedExample(lang: Language) {
  const [a, b] = restored
  if (!a || !b || a.price !== b.price) throw new Error("Expected two shifts at the same price")
  const format = (v: number) => v.toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return lang === "en" ? {
    title: "Will the predictions survive a restart?",
    body: `Use Sales.Fitted to encode the version and fitted parameters as JSON. Restore the model in Sales.Current and try a price of ${a.price}. At ${a.visitors} and ${b.visitors} visitors you get the same estimates as before, ${format(a.expectedSales)} and ${format(b.expectedSales)}.`,
  } : {
    title: "Как повторить расчёт после перезапуска?",
    body: `Схема Sales.Fitted позволяет сохранить версию и параметры модели в JSON. Восстановите модель в Sales.Current и задайте цену ${a.price}. Для ${a.visitors} и ${b.visitors} посетителей прогнозы останутся прежними — ${format(a.expectedSales)} и ${format(b.expectedSales)}.`,
  }
}
