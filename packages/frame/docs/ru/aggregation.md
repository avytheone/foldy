# Группы и квантили

Relay встречается в трёх чеках. Продано четыре копии. Один чек принадлежит участнику клуба, а у другого потерялась отметка о членстве. Какую долю продаж дали участники?

## Выберите единицу подсчёта

```ts
import { Effect } from "effect"
import { Agg, Expr, Frame } from "@foldy/frame"

const sales = Frame.fromRows([
  { title: "Relay", units: 2, member: true },
  { title: "Relay", units: 1, member: null },
  { title: "Relay", units: 1, member: false },
])

const report = sales.pipe(
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({
    receipts: Agg.count(),
    copies: Agg.sum($.units),
    amongKnown: Agg.share($.member),
    amongAll: Expr.ratio(Agg.countWhere($.member), Agg.count()),
  })),
)
console.table(await Effect.runPromise(Frame.collect(report).pipe(Effect.provide(Frame.local))))
```

`groupBy` задаёт ключи. `summarize` возвращает по строке на ключ. В группе много исходных строк, поэтому каждое выражение должно указывать, как объединять значения.

| Столбец | Relay | Откуда число |
| --- | ---: | --- |
| `receipts` | 3 | `count` считает строки. |
| `copies` | 4 | `sum` складывает количество копий. |
| `amongKnown` | 0,5 | Из двух известных отметок одна положительная. |
| `amongAll` | ⅓ | Один подтверждённый участник на три чека. |

Обе доли относятся к чекам. Если важны **экземпляры**, складывайте количество пластинок. Подтверждённый участник купил две из четырёх, поэтому его доля в штуках равна 50%. [Сравнить с Orbit](../../examples/groups.ts).

## Пропуски и пустой вход

- `Agg.countWhere` считает истинные условия. `Agg.nUnique` считает разные значения и пропускает пустые, если не задать `includeNull: true`.
- `sum`, `mean`, `min`, `max` и `quantile` пропускают пустые значения, учитывают ноль и возвращают `null`, если ничего не известно. Общая сводка пустой таблицы даёт строку с нулевым счётчиком. С группировкой строк не будет.
- `Agg.weightedMean($.price, { weight: $.units })` даёт одинаковый вес каждому экземпляру. Пары с пропуском и нулевой вес ничего не добавляют. Отрицательный вес при известном значении даёт ошибку. Без положительного веса результат равен `null`.

Суммам и средним нужны конечные значения. Минимум, максимум и квантили отвергают `NaN`. Интерполяция между бесконечностями разных знаков даёт `DataViolation`. Неверные параметры квантили выявляются при [проверке плана](execution.md) даже для пустой таблицы.

## Оцените срок доставки

Четыре поставки заняли 2, 4, 10 и 20 дней. У пятой нет даты поступления. Какой срок покрыл хотя бы 90% известных поставок?

```ts
import { Effect } from "effect"
import { Frame, Series } from "@foldy/frame"

const days = Series.fromValues([2, 4, null, 10, 20])
const p90 = Series.quantile(days, 0.9, { method: "nearestRank", empty: "null" })
console.log(await Effect.runPromise(p90.pipe(Effect.provide(Frame.local))))
```

[Запустите оба метода](../../examples/quantile.ts). `nearestRank` берёт наблюдаемое значение с номером `max(1, ceil(p × n))`, считая с единицы. Четвёртое значение равно **20**. `linear` использует позицию `(n − 1) × p` с нуля, здесь 2,7. Интерполяция от 10 до 20 даёт **17**. В этот расчётный срок уложились только три поставки.

Для столбца возьмите `Frame.series(shipments, $ => $.days)`. Для расчёта по каждому поставщику добавьте `Agg.quantile($.days, 0.9, { method: "linear" })` в сводку. Вероятность должна быть конечной, от 0 до 1 включительно.
