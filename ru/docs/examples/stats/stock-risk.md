# Хватит ли восьми копий?

По модели Пуассона со средним спросом шесть заказов за смену восьми копий не хватит примерно в 15% случаев. Девяти хватит хотя бы в 90% смен.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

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

Распределение описывает, какие значения может принять величина и как часто они встречаются. Оно пригодится, когда нужно выбрать размер очереди или другой лимит. Соберите наблюдения за одинаковые периоды и оцените, как часто лимита будет мало.

[Спрос и распределения](/foldy/ru/docs/distributions.md)

## API в коде

[`Distribution.poisson`](/foldy/ru/docs/reference/stats/Distribution.poisson.md) · [`law.survival`](/foldy/ru/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`law.sample`](/foldy/ru/docs/reference/stats/law.sample.md) · [`Stats.empirical`](/foldy/ru/docs/reference/stats/Stats.empirical.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
