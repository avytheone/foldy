# IndependentTTestOptions

`@foldy/stats` · type

Use `variance: "welch"` (default) to allow different variances. `"pooled"` assumes equal variances and uses n₁ + n₂ − 2 degrees of freedom. Both need at least two observations per group.

```ts
import type { IndependentTTestOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface IndependentTTestOptions extends TTestOptions {
    readonly variance?: "welch" | "pooled";
}
```

```ts
nullValue?: number
confidence?: number
alternative?: Alternative
```

- [`IndependentTTestOptions.variance`](/foldy/docs/reference/stats/IndependentTTestOptions/#member-variance) — Welch allows different variances. Pool only if a shared population variance is credible. Default `"welch"`.
- [`IndependentTTestOptions.nullValue`](/foldy/docs/reference/stats/IndependentTTestOptions/#member-nullValue) — Hypothesized value in the units of the estimate. Default `0`.
- [`IndependentTTestOptions.confidence`](/foldy/docs/reference/stats/IndependentTTestOptions/#member-confidence) — Confidence level strictly between 0 and 1. Default `0.95`.
- [`IndependentTTestOptions.alternative`](/foldy/docs/reference/stats/IndependentTTestOptions/#member-alternative) — Compare the mean of the true group minus that of the false group to `nullValue`. Choose `greater` for a larger difference or `less` for a smaller one. Default `"two-sided"`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type IndependentTTestResult, type IndependentTTestOptions,
} from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const settings: IndependentTTestOptions = { variance: "welch" }
const read = data.pipe(
  Stats.independentTTest({ value: $ => $.x, group: $ => $.flag, ...settings }),
  Effect.provide(Frame.local),
)
const result: IndependentTTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.estimate]))
```

Expected output

```json
["welch",3]
```

## Behavior

The finite `nullValue` defaults to 0. `confidence` defaults to 0.95 and lies strictly between 0 and 1. A zero standard error gives `ConstantSample`.

## See also

- [Is the gain large enough?](/foldy/docs/mean-tests.md)

[`Stats.independentTTest`](/foldy/docs/reference/stats/Stats.independentTTest.md) · [`TTestOptions`](/foldy/docs/reference/stats/TTestOptions.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L12)
