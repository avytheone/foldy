# Стоимость заказа

К субботе хочется пополнить запас каждого дефицитного альбома до шести экземпляров. Поставщик просит 12 долларов за Relay и 14 за Orbit. Хватит ли 120 долларов?

## Подставьте цену каждого альбома

Возьмём две строки из [первого запроса](start.md). Для каждой нужна цена из второй таблицы. В обеих таблицах есть поле `title`. В реальном каталоге у альбома бывает несколько изданий, поэтому там лучше взять идентификатор издания.

```ts
import { Effect } from "effect"
import { Columns, Expr, Frame } from "@foldy/frame"

const low = Frame.fromRows([
  { title: "Relay", copies: 1 },
  { title: "Orbit", copies: 2 },
])
const prices = Frame.fromRows([
  { title: "Orbit", cents: 1400 },
  { title: "Relay", cents: 1200 },
])
const order = low.pipe(
  Frame.join(prices, {
    on: ["title"], how: "inner", cardinality: "many-to-one",
  }),
  Columns.derive($ => ({ buy: Expr.literal(6).sub($.copies) })),
  Columns.select($ => ({ title: $.title, buy: $.buy, cost: $.buy.mul($.cents) })),
)
console.table(await Effect.runPromise(Frame.collect(order).pipe(Effect.provide(Frame.local))))
```

Поставщик обещает по одной цене на альбом. `many-to-one` проверит это условие. Здесь обе цены известны, поэтому подходит `inner`. Если прайс приходит извне, перед подтверждением заказа [проверьте его левым соединением](combine.md).

## Выберите столбцы для заказа

`derive` добавляет `buy` и сохраняет исходные поля. `select` задаёт окончательный вид заказа. На втором шаге уже можно использовать `buy` в формуле для `cost`. Цены храним в центах.

| title | buy | cost |
| --- | ---: | ---: |
| Relay | 5 | 6000 |
| Orbit | 4 | 5600 |

## Проверьте сумму

Запустите [полный расчёт](../../examples/restock.ts) из корня репозитория. Он читает остатки, подставляет цены и считает позиции и итог по одному [снимку](execution.md).

```sh
bun packages/frame/examples/restock.ts
```

Итого **девять пластинок на 116 долларов**. Остаётся четыре доллара. Замените шесть на семь в `Expr.literal(6)`. Две дополнительные копии прибавят к счёту 26 долларов, и бюджет будет превышен.

Когда придут коробки, сравните остатки до и после поставки. В [delivery.ts](../../examples/delivery.ts) один альбом неожиданно появляется, а другой пропадает. Какие названия покажет сравнение?
