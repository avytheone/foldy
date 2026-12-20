# ConfidenceInterval

`@foldy/stats` · type

Limits at the stated coverage level. Usually the target is a parameter. With `Stats.estimate` and `interval: "prediction"` the target is one future observation. A null endpoint is unbounded. For parameters with a bounded domain, a one-sided result can end at the domain boundary.

```ts
import type { ConfidenceInterval } from "@foldy/stats"
```

## TypeScript

```ts
interface ConfidenceInterval {
    readonly level: number;
    readonly lower: number | null;
    readonly upper: number | null;
}
```

- [`ConfidenceInterval.level`](/foldy/docs/reference/stats/ConfidenceInterval/#member-level) — Nominal coverage under the model across repeated samples, for example 0.95. Check whether the target is a parameter or a future observation.
- [`ConfidenceInterval.lower`](/foldy/docs/reference/stats/ConfidenceInterval/#member-lower) — Lower endpoint. `null` means no finite lower limit. A proportion can instead reach the boundary 0.
- [`ConfidenceInterval.upper`](/foldy/docs/reference/stats/ConfidenceInterval/#member-upper) — Upper endpoint. `null` means no finite upper limit. Check the procedure’s natural parameter range.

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

## Behavior

For a fixed parameter, the level describes how often the procedure aims to cover it across repeated samples under its assumptions. The level does not assign a probability to this particular interval.

## See also

- [Is the gain large enough?](/foldy/docs/mean-tests.md)

[`ConfidenceOptions`](/foldy/docs/reference/stats/ConfidenceOptions.md) · [`TTestResult`](/foldy/docs/reference/stats/TTestResult.md) · [`BinomialTestResult`](/foldy/docs/reference/stats/BinomialTestResult.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Estimate`](/foldy/docs/reference/stats/Estimate.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/inference.ts#L15)
