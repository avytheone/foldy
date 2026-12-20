# Scored

`@foldy/stats` · type

Тип строки `A` после добавления доступных только для чтения числовых прогнозов или координат по осям с именами `N`. Используйте новые имена.

```ts
import type { Scored } from "@foldy/stats"
```

## TypeScript

```ts
type Scored<A, N extends string> = A & Readonly<Record<N, number>>;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Scored } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }),
  Effect.provide(Frame.local),
))
const next = Frame.fromRows([{ width: 5 }])
type Row = Frame.Row<typeof next>
const scored: Frame<Scored<Row, "expected">> = next.pipe(Stats.predict(fit, {
  as: "expected", predictors: $ => ({ size: $.width }),
}))
const rows = await Effect.runPromise(Frame.collect(scored).pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify(rows.map(r => [r.width, Number(r.expected.toFixed(2))])))
```

Результат

```json
[[5,10.5]]
```

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`Stats.predict`](/foldy/ru/docs/reference/stats/Stats.predict.md) · [`Stats.project`](/foldy/ru/docs/reference/stats/Stats.project.md) · [`Fresh`](/foldy/ru/docs/reference/stats/adapter/Fresh.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L27)
