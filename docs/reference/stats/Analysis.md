# Analysis

`@foldy/stats` · type

An Effect yielding an analysis result `B`. Keeps source errors `E` and services `R` while adding `StatsError`, `Frame.Failure` and the executor.

```ts
import type { Analysis } from "@foldy/stats"
```

## TypeScript

```ts
type Analysis<B, E, R> = Effect.Effect<B, E | Frame.Failure | StatsError, R | Frame.Executor>;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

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

Expected output

```json
{"n":1,"dropped":1}
```

## Behavior

Run with a layer suitable for the source. Array input usually needs just `Frame.local`. A CSV path also needs a file system. For Parquet, the selected features must be supported by Polars. The numerical fit runs in memory.

## See also

- [Statistics API](/foldy/docs/stats-api.md)

[`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L20)
