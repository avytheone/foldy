# KolmogorovSmirnovResult

`@foldy/stats` · type

`location` is an observation at the maximum discrepancy. A positive sign puts the empirical CDF above the reference there, a negative one below just before the jump. `ties` flags repeated values.

```ts
import type { KolmogorovSmirnovResult } from "@foldy/stats"
```

## TypeScript

```ts
interface KolmogorovSmirnovResult extends TestResult {
    readonly method: "asymptotic";
    readonly location: number;
    readonly sign: 1 | -1;
    readonly ties: boolean;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`KolmogorovSmirnovResult.n`](/foldy/docs/reference/stats/KolmogorovSmirnovResult/#member-n) — Number of rows retained for this calculation.
- [`KolmogorovSmirnovResult.dropped`](/foldy/docs/reference/stats/KolmogorovSmirnovResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`KolmogorovSmirnovResult.pValue`](/foldy/docs/reference/stats/KolmogorovSmirnovResult/#member-pValue) — Under the null model, probability of an outcome at least as extreme by this test’s rule. Read it alongside the effect size and assumptions.
- [`KolmogorovSmirnovResult.method`](/foldy/docs/reference/stats/KolmogorovSmirnovResult/#member-method) — Uses the asymptotic two-sided Kolmogorov law. Estimate distribution parameters on independent data.
- [`KolmogorovSmirnovResult.statistic`](/foldy/docs/reference/stats/KolmogorovSmirnovResult/#member-statistic) — Largest absolute gap between the empirical and specified cumulative distributions.
- [`KolmogorovSmirnovResult.location`](/foldy/docs/reference/stats/KolmogorovSmirnovResult/#member-location) — Observed value x at the jump with the largest gap. Use the share strictly below x for a negative sign, or at or below x for a positive sign.
- [`KolmogorovSmirnovResult.sign`](/foldy/docs/reference/stats/KolmogorovSmirnovResult/#member-sign) — `1` when the empirical CDF is higher at the gap. `−1` when the theoretical CDF is higher just before the jump.
- [`KolmogorovSmirnovResult.ties`](/foldy/docs/reference/stats/KolmogorovSmirnovResult/#member-ties) — At least two observations coincide. Check rounding or discreteness before relying on a continuous null distribution.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Distribution, Stats, type KolmogorovSmirnovOptions, type KolmogorovSmirnovResult,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: -1 }, { x: 0 }, { x: 1 }])
const read = Effect.gen(function* () {
  const law: KolmogorovSmirnovOptions = { distribution: yield* Distribution.normal() }
  return yield* Stats.kolmogorovSmirnov(data, { value: $ => $.x, ...law })
})
const result: KolmogorovSmirnovResult =
  await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([result.method, result.ties]))
```

Expected output

```json
["asymptotic",false]
```

## See also

- [Which week moved the line?](/foldy/docs/diagnostics.md)

[`Stats.kolmogorovSmirnov`](/foldy/docs/reference/stats/Stats.kolmogorovSmirnov.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L14)
