# Frame.weightedMean

`@foldy/frame` · function

Делит сумму произведений значений на веса на суммарный вес участвующих наблюдений.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.weightedMean($.x, { weight: $.y })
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
  result: Frame.weightedMean($.x, { weight: $.y }),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"result":3}]
```

## Поведение

Неполные пары и нулевые веса пропускаются. Без положительного веса результат равен `null`. В примере вес семь в последней строке тоже исключён, поэтому делитель равен четырём. Доступно локально.

Отрицательный вес при известном значении даёт `negative-weight`. Остальные неконечные участвующие значения дают `non-finite-aggregate-input`. Обе ошибки имеют тип `Frame.DataViolation`.

## TypeScript

```ts
(value: Expr<Measurement>, options: { readonly weight: Expr<Measurement>; }): Expr<Numeric, "group">
```

### Типы из сигнатуры

```ts
type Measurement = Numeric | undefined;
```

```ts
type Numeric = number | null;
```

### Другие пути импорта

- `import type { weightedMean } from "@foldy/frame/adapter"` · `typeof weightedMean`

## Диагностика

- [`negative-weight`](/foldy/ru/docs/troubleshooting/#negative-weight) — В `Frame.weightedMean` встретился отрицательный вес. Проверьте единицы и смысл весов.
- [`non-finite-aggregate-input`](/foldy/ru/docs/troubleshooting/#non-finite-aggregate-input) — В агрегат, требующий конечных чисел, попали NaN или бесконечность. Проверьте участвующие ячейки и расчёт признаков.

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

[`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.mean`](/foldy/ru/docs/reference/frame/Frame.mean.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L94)
