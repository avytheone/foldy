# TTestResult

`@foldy/stats` · type

`statistic` divides `estimate - nullValue` by `standardError`. The interval is centered on the estimate for a two-sided test. `df` is the number of degrees of freedom used for the tail calculation.

```ts
import type { TTestResult } from "@foldy/stats"
```

## TypeScript

```ts
interface TTestResult extends TestResult {
    readonly method: "one-sample" | "paired" | "welch" | "pooled";
    readonly alternative: Alternative;
    readonly nullValue: number;
    readonly estimate: number;
    readonly standardError: number;
    readonly df: number;
    readonly confidenceInterval: ConfidenceInterval;
    readonly cohensD: number;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`TTestResult.n`](/foldy/docs/reference/stats/TTestResult/#member-n) — Number of rows retained for this calculation.
- [`TTestResult.dropped`](/foldy/docs/reference/stats/TTestResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`TTestResult.pValue`](/foldy/docs/reference/stats/TTestResult/#member-pValue) — Under the null model, probability of an outcome at least as extreme by this test’s rule. Read it alongside the effect size and assumptions.
- [`TTestResult.alternative`](/foldy/docs/reference/stats/TTestResult/#member-alternative) — Direction chosen for the test. Decide before seeing the sample which tail or tails count as evidence.
- [`TTestResult.nullValue`](/foldy/docs/reference/stats/TTestResult/#member-nullValue) — Reference for the mean or difference. This lets you test a break-even threshold other than zero.
- [`TTestResult.estimate`](/foldy/docs/reference/stats/TTestResult/#member-estimate) — Sample mean, paired mean of `x − y` or difference of means (`true` minus `false`), before subtracting `nullValue`.
- [`TTestResult.method`](/foldy/docs/reference/stats/TTestResult/#member-method) — Identifies a one-sample, paired or independent calculation. The independent case also records the variance assumption.
- [`TTestResult.standardError`](/foldy/docs/reference/stats/TTestResult/#member-standardError) — Estimated spread of the mean or mean difference across repeated samples. It has the same units as `estimate`.
- [`TTestResult.statistic`](/foldy/docs/reference/stats/TTestResult/#member-statistic) — Signed distance from `nullValue` in standard errors, used for the t test.
- [`TTestResult.df`](/foldy/docs/reference/stats/TTestResult/#member-df) — Degrees of freedom of the t reference distribution. With Welch’s method this can be fractional.
- [`TTestResult.confidenceInterval`](/foldy/docs/reference/stats/TTestResult/#member-confidenceInterval) — Interval for the underlying mean or difference, centered on `estimate` for a two-sided test. In a one-sided test, `less` gives `lower: null` and `greater` gives `upper: null`.
- [`TTestResult.cohensD`](/foldy/docs/reference/stats/TTestResult/#member-cohensD) — Signed difference from `nullValue` in standard deviations. Differences are computed before rounding the means. Use the reported `cohensD` directly. Paired data use the spread of differences. Independent groups use the pooled standard deviation even for Welch’s test.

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

`cohensD` uses the same difference from the null divided by the sample standard deviation, the standard deviation of paired differences or the pooled standard deviation for independent groups, even with Welch inference.

## See also

- [Is the gain large enough?](/foldy/docs/mean-tests.md)

[`Stats.tTest`](/foldy/docs/reference/stats/Stats.tTest.md) · [`Stats.pairedTTest`](/foldy/docs/reference/stats/Stats.pairedTTest.md) · [`ConfidenceInterval`](/foldy/docs/reference/stats/ConfidenceInterval.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L16)
