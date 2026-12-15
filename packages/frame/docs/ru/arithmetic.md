# Арифметика и точность

Пластинка принесла 1004 цента. Делим сумму на семь равных долей и умножаем обратно. Откуда при сверке берётся расхождение?

## Воспроизведите погрешность

```sh
bun packages/frame/examples/royalties.ts
```

[royalties.ts](../../examples/royalties.ts) сверяет исходную сумму с семью долями до форматирования. В JavaScript выражение `1004 / 7 * 7` даёт `1003.9999999999999`. При строгом сравнении этого достаточно для расхождения.

## Сравните до округления

```ts
import { Effect } from "effect"
import { Columns, Frame, Rows } from "@foldy/frame"

const invoices = Frame.fromRows([{ cents: 1004 }])
const audit = invoices.pipe(
  Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
  Columns.derive($ => ({ share: $.cents.div(7) })),
  Rows.where($ => $.share.mul(7).eq($.cents).eq(false)),
)
console.log(await Effect.runPromise(Frame.collect(audit).pipe(Effect.provide(Frame.local))))
```

Результат равен `[]`. `Frame.local` сохраняет точные дроби на протяжении запроса, включая обе ветви соединения и агрегаты. Исходный `invoices` можно использовать с прежними настройками. Polars отклоняет точную арифметику.

Каждое конечное число читается как **фактическое значение binary64**. Десятичную запись вроде `0.1` JavaScript уже округлил. Если считаете центы, передавайте целые числа. Для распределения неделимых центов всё равно потребуется отдельное правило.

## Выберите момент преобразования

- Для чисел есть `add`, `sub`, `mul` и `div`. Выражение `Expr.literal(6).sub($.copies)` ставит константу слева. `Expr.ratio(numerator, denominator)` даёт `null` при нулевом знаменателе.
- `toFloat64()` явно округляет значение внутри запроса. [Снимок](execution.md) сохраняет точные ячейки. `collect`, `preview`, `stream` и `Series.quantile` возвращают обычные числа JavaScript.
- `asString()` превращает известное значение в текст. Это полезно, когда обе ветви `Expr.ifElse` должны вернуть строки. [Polars](../../../polars/docs/ru/README.md) проверяет типы ветвей во избежание неявного преобразования.
