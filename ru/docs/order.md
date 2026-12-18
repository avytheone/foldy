# Стоимость заказа

Если цена у каждой позиции своя, сначала посчитайте стоимость каждой строки, потом сложите итоги. **Вычисляемый столбец** сохраняет промежуточный ответ рядом с исходными числами. Так можно проверить счёт по строкам.

**Вычисляемые столбцы**. Две задачи работают 3 и 5 минут. Тарифы разные, 2 и 4 балла за минуту.

- Время → 8 минут. Сумма длительностей показывает, сколько машинного времени ушло.
- Стоимость → 26 баллов. Сначала посчитайте стоимость каждой задачи. Первая обошлась в 6 баллов, вторая в 20.

К субботе хочется пополнить запас каждого дефицитного альбома до шести экземпляров. Поставщик просит 12 долларов за Relay и 14 за Orbit. Хватит ли 120 долларов?

## Подставьте цену каждого альбома

Возьмём две строки из [первого запроса](/foldy/ru/docs/start.md). Для каждой нужна цена из второй таблицы. В обеих таблицах есть поле `title`. В реальном каталоге у альбома бывает несколько изданий, поэтому там лучше взять идентификатор издания.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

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
  Frame.derive($ => ({ buy: Frame.literal(6).sub($.copies) })),
  Frame.select($ => ({ title: $.title, buy: $.buy, cost: $.buy.mul($.cents) })),
)
console.table(await Effect.runPromise(Frame.collect(order).pipe(Effect.provide(Frame.local))))
```

`many-to-one` проверит, что для каждого известного названия в прайсе не больше одной цены. Отсутствие цены это условие не нарушает. Здесь обе цены известны, поэтому подходит `inner`. Если прайс приходит извне, перед подтверждением заказа [проверьте его левым соединением](/foldy/ru/docs/combine.md).

## Выберите столбцы для заказа

`derive` добавляет `buy` и сохраняет исходные поля. `select` задаёт окончательный вид заказа. На втором шаге уже можно использовать `buy` в формуле для `cost`. Цены храним в центах.

| title | buy | cost |
| --- | ---: | ---: |
| Relay | 5 | 6000 |
| Orbit | 4 | 5600 |

## Проверьте сумму

Запустите [полный расчёт](/foldy/ru/docs/examples/frame/restock.md) из корня репозитория. Он читает остатки, подставляет цены и считает позиции и итог по одному [снимку](/foldy/ru/docs/execution.md).

```sh
bun packages/frame/examples/restock.ts
```

Итого **девять пластинок на 116 долларов**. Остаётся четыре доллара. Замените шесть на семь в `Frame.literal(6)`. Две дополнительные копии прибавят к счёту 26 долларов, и бюджет будет превышен.

Когда придут коробки, сравните остатки до и после поставки. В [delivery.ts](/foldy/ru/docs/examples/frame/delivery.md) один альбом неожиданно появляется, а другой пропадает. Какие названия покажет сравнение?

Когда накопятся чеки, вернитесь к Relay и [рассчитайте запас по прогнозу продаж](/foldy/ru/docs/forecast.md).

[Зачем здесь магазин пластинок? Введение в практикум Side B](/foldy/ru/docs/side-b.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Frame.literal`](/foldy/ru/docs/reference/frame/Frame.literal.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`expr.mul`](/foldy/ru/docs/reference/frame/expr.mul.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
