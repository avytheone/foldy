# IndependentTTestResult

`@foldy/stats` · type

Check `nTrue` and `nFalse` after exclusions. The sign of `estimate` follows `meanTrue - meanFalse`. With Welch’s method the degrees of freedom can be fractional.

```ts
import type { IndependentTTestResult } from "@foldy/stats"
```

## TypeScript

```ts
interface IndependentTTestResult extends TTestResult {
    readonly nTrue: number;
    readonly nFalse: number;
    readonly meanTrue: number;
    readonly meanFalse: number;
}
```

```ts
method: "one-sample" | "paired" | "welch" | "pooled"
alternative: Alternative
nullValue: number
estimate: number
standardError: number
df: number
confidenceInterval: ConfidenceInterval
cohensD: number
statistic: number
pValue: number
n: number
dropped: number
```

- [`IndependentTTestResult.n`](/foldy/docs/reference/stats/IndependentTTestResult/#member-n) — Number of rows retained for this calculation.
- [`IndependentTTestResult.dropped`](/foldy/docs/reference/stats/IndependentTTestResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`IndependentTTestResult.pValue`](/foldy/docs/reference/stats/IndependentTTestResult/#member-pValue) — Under the null model, probability of an outcome at least as extreme by this test’s rule. Read it alongside the effect size and assumptions.
- [`IndependentTTestResult.alternative`](/foldy/docs/reference/stats/IndependentTTestResult/#member-alternative) — Direction chosen for the test. Decide before seeing the sample which tail or tails count as evidence.
- [`IndependentTTestResult.nullValue`](/foldy/docs/reference/stats/IndependentTTestResult/#member-nullValue) — Reference for the mean or difference. This lets you test a break-even threshold other than zero.
- [`IndependentTTestResult.estimate`](/foldy/docs/reference/stats/IndependentTTestResult/#member-estimate) — Sample mean, paired mean of `x − y` or difference of means (`true` minus `false`), before subtracting `nullValue`.
- [`IndependentTTestResult.method`](/foldy/docs/reference/stats/IndependentTTestResult/#member-method) — Identifies a one-sample, paired or independent calculation. The independent case also records the variance assumption.
- [`IndependentTTestResult.standardError`](/foldy/docs/reference/stats/IndependentTTestResult/#member-standardError) — Estimated spread of the mean or mean difference across repeated samples. It has the same units as `estimate`.
- [`IndependentTTestResult.statistic`](/foldy/docs/reference/stats/IndependentTTestResult/#member-statistic) — Signed distance from `nullValue` in standard errors, used for the t test.
- [`IndependentTTestResult.df`](/foldy/docs/reference/stats/IndependentTTestResult/#member-df) — Degrees of freedom of the t reference distribution. With Welch’s method this can be fractional.
- [`IndependentTTestResult.confidenceInterval`](/foldy/docs/reference/stats/IndependentTTestResult/#member-confidenceInterval) — Interval for the underlying mean or difference, centered on `estimate` for a two-sided test. In a one-sided test, `less` gives `lower: null` and `greater` gives `upper: null`.
- [`IndependentTTestResult.cohensD`](/foldy/docs/reference/stats/IndependentTTestResult/#member-cohensD) — Signed difference from `nullValue` in standard deviations. Differences are computed before rounding the means. Use the reported `cohensD` directly. Paired data use the spread of differences. Independent groups use the pooled standard deviation even for Welch’s test.
- [`IndependentTTestResult.nTrue`](/foldy/docs/reference/stats/IndependentTTestResult/#member-nTrue) — Observations retained with `group = true`.
- [`IndependentTTestResult.nFalse`](/foldy/docs/reference/stats/IndependentTTestResult/#member-nFalse) — Observations retained with `group = false`.
- [`IndependentTTestResult.meanTrue`](/foldy/docs/reference/stats/IndependentTTestResult/#member-meanTrue) — Mean of the first group in the subtraction.
- [`IndependentTTestResult.meanFalse`](/foldy/docs/reference/stats/IndependentTTestResult/#member-meanFalse) — Mean of the group subtracted from `meanTrue`.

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

## See also

- [Is the gain large enough?](/foldy/docs/mean-tests.md)

[`Stats.independentTTest`](/foldy/docs/reference/stats/Stats.independentTTest.md) · [`TTestResult`](/foldy/docs/reference/stats/TTestResult.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md) · [`ConfidenceInterval`](/foldy/docs/reference/stats/ConfidenceInterval.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L73)
