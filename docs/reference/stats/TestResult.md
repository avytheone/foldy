# TestResult

`@foldy/stats` · type

Each test defines its own `statistic`. The p-value measures how extreme the result is under the null model and the chosen alternative. It gives no probability that the null is true. Read it alongside the effect and sample size.

```ts
import type { TestResult } from "@foldy/stats"
```

## TypeScript

```ts
interface TestResult extends SampleSize {
    readonly statistic: number;
    readonly pValue: number;
}
```

```ts
n: number
dropped: number
```

- [`TestResult.n`](/foldy/docs/reference/stats/TestResult/#member-n) — Number of rows retained for this calculation.
- [`TestResult.dropped`](/foldy/docs/reference/stats/TestResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`TestResult.pValue`](/foldy/docs/reference/stats/TestResult/#member-pValue) — Under the null model, probability of an outcome at least as extreme by this test’s rule. Read it alongside the effect size and assumptions.
- [`TestResult.statistic`](/foldy/docs/reference/stats/TestResult/#member-statistic) — Observed test statistic. Its units and the direction of more extreme outcomes depend on the chosen test.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type ConfidenceInterval, type ConfidenceOptions,
  type Alternative, type TestResult,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
function analyze(alternative: Alternative) {
  const options: ConfidenceOptions = { confidence: 0.95, alternative }
  return Stats.tTest(data, { value: $ => $.x, nullValue: 2, ...options })
}

const read = analyze("greater").pipe(Effect.provide(Frame.local))
const result = await Effect.runPromise(read)
const bounds: ConfidenceInterval = result.confidenceInterval
const test: TestResult = result
console.log(JSON.stringify({
  n: test.n, p: test.pValue, level: bounds.level, upper: bounds.upper,
}))
```

Expected output

```json
{"n":3,"p":0.5,"level":0.95,"upper":null}
```

## See also

- [Is the gain large enough?](/foldy/docs/mean-tests.md)

[`SampleSize`](/foldy/docs/reference/stats/SampleSize.md) · [`TTestResult`](/foldy/docs/reference/stats/TTestResult.md) · [`Stats.adjustPValues`](/foldy/docs/reference/stats/Stats.adjustPValues.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/inference.ts#L22)
