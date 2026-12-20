# Frame.quantile

`@foldy/frame` · function

Оценивает квантиль в сводке или выполняет отдельный скалярный запрос к серии. Способ выбора ранга задаётся явно.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.quantile($.x, p, { method: "linear" })
Frame.quantile(series, p, options)
series.pipe(Frame.quantile(p, options))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: Frame.Series<number | null> = Frame.fromValues([0, null, 4])
const options = { method: "linear", empty: "null" } satisfies Frame.QuantileOptions
const median = data.pipe(Frame.quantile(0.5, options))
console.log(JSON.stringify(
  await Effect.runPromise(median.pipe(Effect.provide(Frame.local))),
))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: Frame.Series<number | null> = Frame.fromValues([0, null, 4])
const options = { method: "linear", empty: "null" } satisfies Frame.QuantileOptions
const median = Frame.quantile(data, 0.5, options)
console.log(JSON.stringify(
  await Effect.runPromise(median.pipe(Effect.provide(Frame.local))),
))
```

### Результат обоих вариантов

```json
2
```

## Поведение

Задайте `method`. Вариант `"linear"` интерполирует по позиции `p × (n − 1)` в отсортированном массиве с нумерацией от нуля. Вариант `"nearestRank"` выбирает наблюдение `ceil(p × n)` при нумерации от единицы, а при нуле — минимум. Для [0, 4] линейная интерполяция даёт медиану 2, ближайший ранг — 0.

Для группы по умолчанию действует `empty: "null"`. Для серии укажите это явно. Пропуски не участвуют. Пустая выборка даёт `null`.

Первая форма строит групповое выражение. Для серии возвращается Effect, которому нужны `Frame.Executor` и сервисы источника. Подходит `Frame.local`. Внутренние квантили требуют хранения и сортировки наблюдений. На границах достаточно экстремумов.

Вероятность должна быть конечной и лежать в [0, 1], иначе проверка даёт `Frame.InvalidPlan`. Наблюдение `NaN` и интерполяция между бесконечностями разных знаков вызывают `Frame.DataViolation`.

## TypeScript

Перегрузка 1

```ts
(value: Expr<number | null | undefined>, p: number, options: QuantileOptions): Expr<number | null, "group">
```

Перегрузка 2

```ts
(p: number, options: Options): <E, R>(self: Series<number | null, E, R>) => Result<E, R>
```

Перегрузка 3

```ts
<E, R>(input: Series<number | null, E, R>, p: number, options: Options): Result<E, R>
```

### Типы из сигнатуры

```ts
type Options = QuantileOptions & {
    readonly empty: "null";
};
```

```ts
type Result<E, R> = Effect.Effect<number | null, E | FrameError, R | Executor>;
```

### Другие пути импорта

- `import type { quantile } from "@foldy/frame/adapter"` · `typeof quantile`

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

- [Когда ждать доставку?](/foldy/ru/docs/examples/frame/quantile.md)
- [Посчитать долгие доставки](/foldy/ru/docs/examples/stats/lead-times.md)
- [Разрешить статистику и запретить выгрузку](/foldy/ru/docs/examples/frame/executor-errors.md)

[`Frame.QuantileOptions`](/foldy/ru/docs/reference/frame/Frame.QuantileOptions.md) · [`Frame.series`](/foldy/ru/docs/reference/frame/Frame.series.md) · [`Frame.fromValues`](/foldy/ru/docs/reference/frame/Frame.fromValues.md) · [`Stats.empirical`](/foldy/ru/docs/reference/stats/Stats.empirical.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md) · [`Frame.Series`](/foldy/ru/docs/reference/frame/Frame.Series-type.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/series.ts#L42)
