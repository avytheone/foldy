# TTestOptions

`@foldy/stats` · type

The reference is a mean in a one-sample test and a mean difference for paired or independent tests. Use the same units as the measurement.

```ts
import type { TTestOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface TTestOptions extends ConfidenceOptions {
    readonly nullValue?: number;
}
```

```ts
confidence?: number
alternative?: Alternative
```

- [`TTestOptions.nullValue`](/foldy/docs/reference/stats/TTestOptions/#member-nullValue) — Hypothesized value in the units of the estimate. Default `0`.
- [`TTestOptions.confidence`](/foldy/docs/reference/stats/TTestOptions/#member-confidence) — Confidence level strictly between 0 and 1. Default `0.95`.
- [`TTestOptions.alternative`](/foldy/docs/reference/stats/TTestOptions/#member-alternative) — Compare the mean to `nullValue`. For paired readings the differences are `x - y`. Choose `greater` for a larger mean or `less` for a smaller one. Default `"two-sided"`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type TTestResult, type TTestOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
const settings: TTestOptions = { nullValue: 2, alternative: "greater" }
const read = data.pipe(
  Stats.tTest({ value: $ => $.x, ...settings }),
  Effect.provide(Frame.local),
)
const result: TTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.estimate, result.pValue, result.confidenceInterval.upper]))
```

Expected output

```json
[2,0.5,null]
```

## Behavior

The finite `nullValue` defaults to 0. `confidence` defaults to 0.95 and lies strictly between 0 and 1. A zero standard error gives `ConstantSample`.

Set `alternative` to `"two-sided"` (default), `"less"` or `"greater"` before looking at the result. For differences, `greater` refers to `x - y` or the true group minus the false group. Swapping the two variables in a correlation leaves its sign unchanged.

## See also

- [Is the gain large enough?](/foldy/docs/mean-tests.md)

[`Stats.tTest`](/foldy/docs/reference/stats/Stats.tTest.md) · [`Stats.pairedTTest`](/foldy/docs/reference/stats/Stats.pairedTTest.md) · [`ConfidenceOptions`](/foldy/docs/reference/stats/ConfidenceOptions.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L8)
