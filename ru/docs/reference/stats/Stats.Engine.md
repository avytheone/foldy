# Stats.Engine

`@foldy/stats` · type

Выбирает подмножество функций `Stats` для типизированной зависимости. По умолчанию включает `bootstrapMean` и `pca`.

```ts
import type { Stats } from "@foldy/stats"
```

`Stats.Engine`

## TypeScript

```ts
type Engine<Methods extends keyof typeof Stats = "bootstrapMean" | "pca"> = Pick<typeof Stats, Methods>;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Column, type Statistic, type Description, type DescribeOptions } from "@foldy/stats"

const Row = Schema.Struct({ x: Schema.Number })
const field = Frame.field(Row, "x")
const value: Column<typeof Row.Type, number> = field
const engine: Stats.Engine<"describe"> = Stats
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const describe: Statistic<{ value: "number" }, DescribeOptions, Description> =
  engine.describe
const read = describe(data, { value }).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify((await Effect.runPromise(read)).mean))
```

Результат

```json
2
```

## Поведение

Псевдоним использует `Pick` из TypeScript. Сервис в Effect не устанавливается, выполнение расчёта требует обычных зависимостей фрейма.

## См. также

- [Справочник по статистике](/foldy/ru/docs/stats-api.md)

[`Stats`](/foldy/ru/docs/reference/stats/Stats.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Stats.pca`](/foldy/ru/docs/reference/stats/Stats.pca.md) · [`Stats.bootstrapMean`](/foldy/ru/docs/reference/stats/Stats.bootstrapMean.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/index.ts#L118)
