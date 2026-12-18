# Order the next shipment

Restore two fits from JSON. Use Holt–Winters for the roster and ARIMA for the weekly order. Round 39.05 up and subtract the copy on the shelf. Order 39 for $468.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/forecast/examples/next-week.ts
```

When copying this program, include these files in the same folder.

- [relay.ts](/foldy/docs/examples/forecast/relay.md)
- [components.ts](/foldy/docs/examples/forecast/components.md)
- [changes.ts](/foldy/docs/examples/forecast/changes.md)

[forecast/examples/next-week.ts](https://github.com/avytheone/foldy/blob/main/packages/forecast/examples/next-week.ts)

```ts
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
```

Choose an error metric that matches your decision. For staffing each day, count the size of each day’s miss regardless of sign. For one order covering a whole week, compare weekly totals. Early and late errors can cancel in the total.

[Replay seven Sunday orders](/foldy/docs/backtesting.md)

## API in this code

[`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
