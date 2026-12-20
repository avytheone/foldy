# Analysis

`@foldy/stats` · type

Effect с результатом анализа `B`. Сохраняет ошибки `E` и сервисы `R` источника, добавляет `StatsError`, `Frame.Failure` и исполнитель.

```ts
import type { Analysis } from "@foldy/stats"
```

## TypeScript

```ts
type Analysis<B, E, R> = Effect.Effect<B, E | Frame.Failure | StatsError, R | Frame.Executor>;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Analysis, type Description, type Selector, type SampleOptions, type SampleSize,
} from "@foldy/stats"

type Row = { x: number | null }
const value: Selector<Row, number> = $ => $.x
const options: SampleOptions = { missing: "drop", maxRows: 2 }
const data = Frame.fromRows<Row>([{ x: 1 }, { x: null }])
const read: Analysis<Description, never, never> =
  Stats.describe(data, { value, ...options })
const { n, dropped }: SampleSize = await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify({ n, dropped }))
```

Результат

```json
{"n":1,"dropped":1}
```

## Поведение

Предоставьте слой, подходящий источнику. Для массива обычно достаточно `Frame.local`. Пути CSV нужна и файловая система. Для Parquet выбранные признаки должны поддерживаться в Polars. Численный расчёт проходит в памяти.

## См. также

- [Справочник по статистике](/foldy/ru/docs/stats-api.md)

[`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L20)
