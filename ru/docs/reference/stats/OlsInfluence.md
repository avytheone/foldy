# OlsInfluence

`@foldy/stats` · type

Поле `fit` поддерживает обычные операции МНК. В `diagnostics` находится локальный фрейм оставшихся наблюдений с заданными идентификаторами. После обучения ему не нужен исходный источник.

```ts
import type { OlsInfluence } from "@foldy/stats"
```

## TypeScript

```ts
interface OlsInfluence<A extends object, K extends string, Id extends Category> {
    readonly fit: OlsFit<A, K>;
    readonly diagnostics: Frame<Influence<Id>>;
}
```

- [`OlsInfluence.fit`](/foldy/ru/docs/reference/stats/OlsInfluence/#member-fit) — Модель МНК на полных наблюдениях. Все диагностические показатели относятся к ней.
- [`OlsInfluence.diagnostics`](/foldy/ru/docs/reference/stats/OlsInfluence/#member-diagnostics) — Локальный фрейм со строками `Influence`. Ключ задаётся идентификатором наблюдения. Используйте `Frame.local` для чтения.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type OlsInfluence, type InfluenceOptions, type Influence,
} from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const options: InfluenceOptions<Row, "size", number> = {
  key: $ => $.x, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = data.pipe(
  Stats.olsInfluence(options),
  Effect.provide(Frame.local),
)
const result: OlsInfluence<Row, "size", number> = await Effect.runPromise(read)
console.log(JSON.stringify(
  (await Effect.runPromise(Frame.collect(result.diagnostics).pipe(
    Effect.provide(Frame.local),
  ))).map((row: Influence<number>) => [row.key, Number(row.leverage.toFixed(1))])
))
```

Результат

```json
[[1,0.7],[2,0.3],[3,0.3],[4,0.7]]
```

## См. также

- [Какая неделя изменила прогноз?](/foldy/ru/docs/diagnostics.md)

[`Stats.olsInfluence`](/foldy/ru/docs/reference/stats/Stats.olsInfluence.md) · [`OlsFit`](/foldy/ru/docs/reference/stats/OlsFit.md) · [`Influence`](/foldy/ru/docs/reference/stats/Influence.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/influence.ts#L28)
