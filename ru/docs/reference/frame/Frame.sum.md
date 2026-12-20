# Frame.sum

`@foldy/frame` · function

Складывает известные числа группы. Позволяет отличить отсутствие наблюдений от нулевой суммы.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.sum($.x)
```

Результат `Frame.Expr<number | null, "group">`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: Frame.sum($.x),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":4}]
```

## Поведение

Ноль участвует в расчёте. Пропущенные поля, `null` и `undefined` исключаются. Если известных наблюдений нет, в том числе на пустом входе, результат равен `null`. Неконечное участвующее число даёт `Frame.DataViolation` с правилом `non-finite-aggregate-input`.

Локальный накопитель суммирует конечные числа binary64 в целых единицах и затем округляет результат. Он может отличаться от последовательного сложения чисел в JavaScript.

## TypeScript

```ts
(value: Expr<Measurement>): Expr<Numeric, "group">
```

### Типы из сигнатуры

```ts
type Measurement = Numeric | undefined;
```

```ts
type Numeric = number | null;
```

### Другие пути импорта

- `import type { sum } from "@foldy/frame/adapter"` · `typeof sum`

## Диагностика

- [`non-finite-aggregate-input`](/foldy/ru/docs/troubleshooting/#non-finite-aggregate-input) — В агрегат, требующий конечных чисел, попали NaN или бесконечность. Проверьте участвующие ячейки и расчёт признаков.

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

- [Сколько стоит заказ?](/foldy/ru/docs/examples/frame/restock.md)
- [Какая доля продаж у участников клуба?](/foldy/ru/docs/examples/frame/groups.md)
- [Разделить продажи по каналам](/foldy/ru/docs/examples/frame/pivot.md)

[`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.mean`](/foldy/ru/docs/reference/frame/Frame.mean.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L52)
