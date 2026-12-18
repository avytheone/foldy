# Compare equal hours

The hosted booth sold 18 records against 20 in self-service hours. Allowing for the shorter schedule gives three sales per hour against two.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/booth-hours.ts
```

[stats/examples/booth-hours.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/booth-hours.ts)

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// The shop starts keeping track of booth hours and staff coverage.
const shifts = Frame.fromRows([
  { host: false, hours: 2, sales: 4 }, { host: false, hours: 3, sales: 5 },
  { host: false, hours: 2, sales: 6 }, { host: false, hours: 3, sales: 5 },
  { host: true, hours: 1, sales: 2 }, { host: true, hours: 2, sales: 6 },
  { host: true, hours: 1, sales: 4 }, { host: true, hours: 2, sales: 6 },
])

export class HourlySales extends Stats.Glm("side-b/HourlySales", {
  version: 1,
  requires: { host: Schema.Boolean, hours: Schema.Number },
  trainOnly: { sales: Schema.Number },
  as: "expected",
  family: "poisson",
  response: $ => $.sales,
  predictors: $ => ({ staffed: Frame.ifElse($.host, 1, 0) }),
  exposure: $ => $.hours,
}) {}

export const coverage = Effect.gen(function*() {
  const totals = yield* shifts.pipe(
    Frame.groupBy($ => ({ host: $.host })),
    Frame.summarize($ => ({ hours: Frame.sum($.hours), sales: Frame.sum($.sales) })),
    Frame.collect,
  )
  const fit = yield* HourlySales.fit(shifts)
  const schedule = Frame.fromRows([1, 3, 6].flatMap(hours => [
    { host: false, hours }, { host: true, hours },
  ]))
  const plans = yield* Frame.collect(fit.predict(schedule))
  const host = fit.coefficients.staffed
  return {
    totals, plans, ratio: Math.exp(host.estimate),
    lower: Math.exp(host.confidenceInterval.lower!), upper: Math.exp(host.confidenceInterval.upper!),
  }
})

if (import.meta.main) {
  const { totals, plans, ...ratio } = await Effect.runPromise(coverage.pipe(Effect.provide(Frame.local)))
  console.table(totals)
  console.table(plans.map(row => ({ ...row, expected: row.expected.toFixed(2) })))
  console.log("Rate ratio and 95% confidence limits", ratio.ratio.toFixed(2), [ratio.lower.toFixed(2), ratio.upper.toFixed(2)])
}
```

Exposure is how much opportunity there was for events to happen. Record a positive duration or population size alongside each count. This lets you compare rates across different lengths of observation and predict a count for a new duration.

[Counts and probabilities](/foldy/docs/generalized-models.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.Glm`](/foldy/docs/reference/stats/Stats.Glm-model.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
