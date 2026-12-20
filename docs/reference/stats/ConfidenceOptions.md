# ConfidenceOptions

`@foldy/stats` · type

Pick a confidence level strictly between 0 and 1, default 0.95. Two-sided intervals split the remaining probability equally between the tails. A one-sided interval puts it all in one tail.

```ts
import type { ConfidenceOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface ConfidenceOptions extends TestOptions {
    readonly confidence?: number;
}
```

```ts
alternative?: Alternative
```

- [`ConfidenceOptions.confidence`](/foldy/docs/reference/stats/ConfidenceOptions/#member-confidence) — Confidence level strictly between 0 and 1. Default `0.95`.
- [`ConfidenceOptions.alternative`](/foldy/docs/reference/stats/ConfidenceOptions/#member-alternative) — Choose `less` or `greater` for a prespecified directional test. Choose the direction before reading the outcomes. Default `"two-sided"`.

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

Set `alternative` to `"two-sided"` (default), `"less"` or `"greater"` before looking at the result. For differences, `greater` refers to `x - y` or the true group minus the false group. Swapping the two variables in a correlation leaves its sign unchanged.

## See also

- [Is the gain large enough?](/foldy/docs/mean-tests.md)

[`Alternative`](/foldy/docs/reference/stats/Alternative.md) · [`ConfidenceInterval`](/foldy/docs/reference/stats/ConfidenceInterval.md) · [`Stats.tTest`](/foldy/docs/reference/stats/Stats.tTest.md) · [`TestOptions`](/foldy/docs/reference/stats/TestOptions.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/inference.ts#L10)
