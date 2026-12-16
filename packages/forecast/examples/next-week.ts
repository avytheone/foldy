import { Effect, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Changes } from "./changes.ts"
import { Demand } from "./components.ts"
import { history } from "./relay.ts"

// Train on the same receipts. The two decisions use different loss functions.
export const Plan = Schema.fromJsonString(Schema.Struct({
  weekly: Changes.Fitted,
  daily: Demand.Fitted,
}))
export const save = Frame.withMaterialized(history, snapshot =>
  Effect.all({ weekly: Changes.fit(snapshot), daily: Demand.fit(snapshot) }).pipe(
    Effect.flatMap(Schema.encodeEffect(Plan)),
  ),
)
export const load = (text: string) => Layer.unwrap(Schema.decodeUnknownEffect(Plan)(text).pipe(
  Effect.map(({ weekly, daily }) => Layer.merge(
    Layer.succeed(Changes.Current, weekly),
    Layer.succeed(Demand.Current, daily),
  )),
))

// The supplier delivers on Monday. There is one copy on the shelf, no deliveries in transit.
export const order = Effect.gen(function*() {
  const options = { horizon: 7, confidence: 0.8 }
  const days = yield* Frame.collect(yield* Demand.predict(options))
  const { prediction: expected, lower, upper } = yield* Changes.total(options)
  const buy = Math.max(0, Math.ceil(expected) - 1)
  return { days, expected, lower, upper, buy, cents: 1200 * buy }
})

if (import.meta.main) {
  const json = await Effect.runPromise(save.pipe(Effect.provide(Frame.local)))
  const { days, ...summary } = await Effect.runPromise(order.pipe(Effect.provide(load(json)), Effect.provide(Frame.local)))
  console.log("Staffing forecast (Holt–Winters)")
  console.table(days)
  console.log("Weekly order (ARIMA)", summary)
}
