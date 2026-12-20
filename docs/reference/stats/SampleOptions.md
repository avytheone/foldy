# SampleOptions

`@foldy/stats` · type

Control missing values and the number of input rows retained for a frame analysis.

```ts
import type { SampleOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface SampleOptions {
    readonly missing?: "drop" | "fail";
    readonly maxRows?: number;
}
```

- [`SampleOptions.missing`](/foldy/docs/reference/stats/SampleOptions/#member-missing) — By default, drop whole rows with `null` or `undefined` in any selected field before validating the remaining cells. With `fail`, missing values are errors. A retained `NaN` or infinity gives `InvalidObservation`. Default `"drop"`.
- [`SampleOptions.maxRows`](/foldy/docs/reference/stats/SampleOptions/#member-maxRows) — Nonnegative safe integer limiting input rows before dropping missing observations. Omit for no cap. Exceeding it fails with `Frame.OutputLimitExceeded`.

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

Only selected cells participate. If any is absent, null or undefined, `"drop"` excludes the observation from every selected column. With `"fail"` the first invalid observation stops validation after the projection has been collected. A source error or row limit can surface earlier. Zero is observed. A nonfinite participating number is invalid under either policy.

`maxRows` defaults to unbounded and accepts nonnegative safe integers. An extra projected row gives `Frame.OutputLimitExceeded` before dropping missing data. To restrict the population intentionally, use a filter or a limit on the frame.

## See also

- [Statistics API](/foldy/docs/stats-api.md)

[`SampleSize`](/foldy/docs/reference/stats/SampleSize.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Frame.OutputLimitExceeded`](/foldy/docs/reference/frame/Frame.OutputLimitExceeded.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L8)
