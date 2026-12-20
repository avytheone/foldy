# Correlation

`@foldy/stats` · type

`inference` records the calibration of the p-value. Pearson uses a t test. Spearman uses a t approximation and Kendall a normal approximation.

```ts
import type { Correlation } from "@foldy/stats"
```

## TypeScript

```ts
interface Correlation extends SampleSize {
    readonly method: CorrelationMethod;
    readonly coefficient: number;
    readonly alternative: Alternative;
    readonly pValue: number;
    readonly inference: "pearson-t" | "spearman-t-approximation" | "kendall-normal-approximation";
    readonly confidenceInterval: ConfidenceInterval | null;
}
```

```ts
n: number
dropped: number
```

- [`Correlation.n`](/foldy/docs/reference/stats/Correlation/#member-n) — Number of rows retained for this calculation.
- [`Correlation.dropped`](/foldy/docs/reference/stats/Correlation/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`Correlation.alternative`](/foldy/docs/reference/stats/Correlation/#member-alternative) — Direction chosen for the test. Decide before seeing the sample which tail or tails count as evidence.
- [`Correlation.pValue`](/foldy/docs/reference/stats/Correlation/#member-pValue) — Under the null model, probability of an outcome at least as extreme by this test’s rule. Read it alongside the effect size and assumptions.
- [`Correlation.coefficient`](/foldy/docs/reference/stats/Correlation/#member-coefficient) — Association from −1 to 1. Its sign gives direction. A zero coefficient can coexist with a strong curved relationship.
- [`Correlation.method`](/foldy/docs/reference/stats/Correlation/#member-method) — Pearson uses the original values, Spearman uses average ranks, Kendall’s tau-b compares pairs and accounts for ties.
- [`Correlation.inference`](/foldy/docs/reference/stats/Correlation/#member-inference) — Reference for the p-value. Spearman uses a t approximation and Kendall a normal approximation.
- [`Correlation.confidenceInterval`](/foldy/docs/reference/stats/Correlation/#member-confidenceInterval) — Fisher z interval for Pearson’s r from four complete pairs onwards. `null` for three pairs or either rank method.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Correlation, type CorrelationOptions, type CorrelationMethod,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const method: CorrelationMethod = "spearman"
const settings: CorrelationOptions = { method }
const read = data.pipe(
  Stats.correlation({ x: $ => $.x, y: $ => $.y, ...settings }),
  Effect.provide(Frame.local),
)
const result: Correlation = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.coefficient]))
```

Expected output

```json
["spearman",-1]
```

## Behavior

Only Pearson with more than three complete pairs provides a Fisher-transformed confidence interval. A one-sided interval extends to −1 or 1. Otherwise `confidenceInterval` is null.

## See also

- [Plays and sales](/foldy/docs/correlation.md)

[`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md) · [`ConfidenceInterval`](/foldy/docs/reference/stats/ConfidenceInterval.md) · [`CorrelationMethod`](/foldy/docs/reference/stats/CorrelationMethod.md) · [`SampleSize`](/foldy/docs/reference/stats/SampleSize.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L20)
