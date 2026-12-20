# Frame.VarianceOptions

`@foldy/frame` · type

Задаёт делитель дисперсии, стандартного отклонения и ковариации.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.VarianceOptions`

## TypeScript

```ts
interface VarianceOptions {
    readonly ddof?: number;
}
```

- [`Frame.VarianceOptions.ddof`](/foldy/ru/docs/reference/frame/Frame.VarianceOptions/#member-ddof) — Неотрицательное безопасное целое, которое вычитается из числа наблюдений в знаменателе. Для всей наблюдаемой совокупности укажите 0. По умолчанию `1`.

### Другие пути импорта

- `import type { VarianceOptions } from "@foldy/frame/adapter"` · `VarianceOptions`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const options: Frame.VarianceOptions = { ddof: 0 }
const plan = Frame.fromRows([{ x: 0 }, { x: 4 }]).pipe(
  Frame.summarize($ => ({ variance: Frame.variance($.x, options) })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
[{"variance":4}]
```

## Поведение

По умолчанию `ddof` равен 1. Для генеральной совокупности задайте 0. При `n` известных наблюдениях делитель равен `n - ddof`. При `n ≤ ddof` результат равен `null`. Отрицательный, дробный или небезопасный `ddof` даёт `Frame.InvalidPlan` ещё до чтения.

## См. также

- [Группы и квантили](/foldy/ru/docs/aggregation.md)

[`Frame.variance`](/foldy/ru/docs/reference/frame/Frame.variance.md) · [`Frame.stdDev`](/foldy/ru/docs/reference/frame/Frame.stdDev.md) · [`Frame.covariance`](/foldy/ru/docs/reference/frame/Frame.covariance.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L13)
