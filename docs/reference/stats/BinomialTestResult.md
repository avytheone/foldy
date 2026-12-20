# BinomialTestResult

`@foldy/stats` · type

`probability` records the null. `statistic` and `proportion` both equal successes divided by the number of complete trials. The exact Clopper–Pearson interval stays within [0, 1].

```ts
import type { BinomialTestResult } from "@foldy/stats"
```

## TypeScript

```ts
interface BinomialTestResult extends TestResult {
    readonly alternative: Alternative;
    readonly probability: number;
    readonly successes: number;
    readonly proportion: number;
    readonly confidenceInterval: ConfidenceInterval;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`BinomialTestResult.n`](/foldy/docs/reference/stats/BinomialTestResult/#member-n) — Number of rows retained for this calculation.
- [`BinomialTestResult.dropped`](/foldy/docs/reference/stats/BinomialTestResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`BinomialTestResult.pValue`](/foldy/docs/reference/stats/BinomialTestResult/#member-pValue) — Under the null model, probability of an outcome at least as extreme by this test’s rule. Read it alongside the effect size and assumptions.
- [`BinomialTestResult.alternative`](/foldy/docs/reference/stats/BinomialTestResult/#member-alternative) — Direction chosen for the test. Decide before seeing the sample which tail or tails count as evidence.
- [`BinomialTestResult.successes`](/foldy/docs/reference/stats/BinomialTestResult/#member-successes) — Number of true outcomes among `n` trials.
- [`BinomialTestResult.proportion`](/foldy/docs/reference/stats/BinomialTestResult/#member-proportion) — Observed fraction `successes / n`.
- [`BinomialTestResult.probability`](/foldy/docs/reference/stats/BinomialTestResult/#member-probability) — Success probability specified by the null hypothesis.
- [`BinomialTestResult.statistic`](/foldy/docs/reference/stats/BinomialTestResult/#member-statistic) — Same as `proportion`. Use `successes` for the integer count. Multiplying the ratio by `n` can introduce rounding error.
- [`BinomialTestResult.confidenceInterval`](/foldy/docs/reference/stats/BinomialTestResult/#member-confidenceInterval) — Exact Clopper–Pearson interval for the success probability. Its endpoints stay between 0 and 1 even for a one-sided test.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type BinomialTestResult, type BinomialTestOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: BinomialTestOptions = { probability: 0.5 }
const read = data.pipe(
  Stats.binomialTest({ success: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: BinomialTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.successes, result.proportion]))
```

Expected output

```json
[3,0.5]
```

## See also

- [Invitations and purchases](/foldy/docs/proportions.md)

[`Stats.binomialTest`](/foldy/docs/reference/stats/Stats.binomialTest.md) · [`ConfidenceInterval`](/foldy/docs/reference/stats/ConfidenceInterval.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L12)
