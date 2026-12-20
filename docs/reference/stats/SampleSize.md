# SampleSize

`@foldy/stats` · type

`n` counts complete observations used by the calculation. `dropped` counts rows excluded for missing selected cells. Rows filtered out before the analysis are outside both counts.

```ts
import type { SampleSize } from "@foldy/stats"
```

## TypeScript

```ts
interface SampleSize {
    readonly n: number;
    readonly dropped: number;
}
```

- [`SampleSize.n`](/foldy/docs/reference/stats/SampleSize/#member-n) — Number of rows retained for this calculation.
- [`SampleSize.dropped`](/foldy/docs/reference/stats/SampleSize/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.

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

## See also

- [Statistics API](/foldy/docs/stats-api.md)

[`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L14)
