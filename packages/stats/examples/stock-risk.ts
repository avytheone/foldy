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
