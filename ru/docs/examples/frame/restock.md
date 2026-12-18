# Сколько стоит заказ?

Пять экземпляров Relay и четыре Orbit стоят 11 600 центов. Строки и итог получены из одного снимка.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/restock.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [shelf.ts](/foldy/ru/docs/examples/frame/shelf.md)

[frame/examples/restock.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/restock.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { lowStock } from "./shelf.ts"

// The distributor quotes wholesale prices in cents. Refill each low title to six.
const prices = Frame.fromRows([
  { title: "Orbit", cents: 1400 },
  { title: "Relay", cents: 1200 },
])

export const order = lowStock(3).pipe(
  Frame.join(prices, { on: ["title"], how: "inner", cardinality: "many-to-one" }),
  Frame.derive($ => ({ buy: Frame.literal(6).sub($.copies) })),
  Frame.select($ => ({ title: $.title, buy: $.buy, cost: $.buy.mul($.cents) })),
)

export const bill = Frame.withMaterialized(order, lines => Effect.all({
  lines: Frame.collect(lines),
  totals: lines.pipe(
    Frame.summarize($ => ({ records: Frame.sum($.buy), cents: Frame.sum($.cost) })),
    Frame.collect,
  ),
}))

if (import.meta.main) console.log(JSON.stringify(await Effect.runPromise(bill.pipe(Effect.provide(Frame.local))), null, 2))
```

Если цена у каждой позиции своя, сначала посчитайте стоимость каждой строки, потом сложите итоги. Вычисляемый столбец сохраняет промежуточный ответ рядом с исходными числами. Так можно проверить счёт по строкам.

[Стоимость заказа](/foldy/ru/docs/order.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Frame.literal`](/foldy/ru/docs/reference/frame/Frame.literal.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`expr.mul`](/foldy/ru/docs/reference/frame/expr.mul.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
