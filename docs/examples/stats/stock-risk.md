# Will eight copies last?

With six orders per shift on average under a Poisson model, demand exceeds eight about 15% of the time. Nine copies cover at least 90% of shifts.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/stock-risk.ts
```

[stats/examples/stock-risk.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/stock-risk.ts)

```ts
import { Effect, Random } from "effect"
import { Frame } from "@foldy/frame"
import { Distribution, Stats } from "@foldy/stats"

// Start with a planning assumption of six orders per shift. Revisit it in count-forecast.ts.
export const risk = Effect.fn("stockRisk")(function*(rate: number, stock: number) {
  const demand = yield* Distribution.poisson({ rate })
  return {
    stock, rate, stockout: demand.survival(stock),
    stockFor90Percent: yield* demand.quantile(0.9),
  }
})

if (import.meta.main) {
  const check = Effect.gen(function*() {
    const demand = yield* Distribution.poisson({ rate: 6 })
    const draws = yield* demand.sample(2_000).pipe(Random.withSeed("side-b"))
    const simulation = yield* Stats.empirical(Frame.fromRows(draws.map(orders => ({ orders }))), {
      value: $ => $.orders,
    })
    return { ...yield* risk(6, 8), simulatedStockout: simulation.survival(8) }
  })
  console.log(await Effect.runPromise(check.pipe(Effect.provide(Frame.local))))
}
```

A distribution describes which values a quantity can take and how likely they are. It helps when you need to size a queue or set a limit. Start with past counts over equal periods and ask how often demand might exceed capacity.

[Demand and distributions](/foldy/docs/distributions.md)

## API in this code

[`Distribution.poisson`](/foldy/docs/reference/stats/Distribution.poisson.md) · [`law.survival`](/foldy/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`law.sample`](/foldy/docs/reference/stats/law.sample.md) · [`Stats.empirical`](/foldy/docs/reference/stats/Stats.empirical.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
