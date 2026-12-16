import { Effect, Schema } from "effect"
import { Agg, Columns, Frame, Rows } from "@foldy/frame"
import { Sales, sales, upcoming } from "../../../stats/examples/sales.ts"

const requests = Frame.fromRows([{ ms: 240 }, { ms: 175 }, { ms: 320 }])

export const examples = Effect.gen(function*() {
  const times = requests.pipe(
    Columns.select($ => ({
      seconds: $.ms.div(1000),
    })),
  )

  const slow = requests.pipe(
    Rows.where($ => $.ms.gt(200)),
    Frame.summarize($ => ({
      mean: Agg.mean($.ms),
    })),
  )

  const model = yield* Sales.fit(sales)
  const Json = Schema.fromJsonString(Sales.Fitted)
  const encode = Schema.encodeEffect(Json)
  const decode = Schema.decodeUnknownEffect(Json)
  const saved = yield* encode(model)
  const copy = yield* decode(saved)
  const forecast = copy.predict(upcoming)

  return {
    times: yield* Frame.collect(times),
    slow: yield* Frame.collect(slow),
    forecast: yield* Frame.collect(forecast),
  }
})
