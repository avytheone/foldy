# Alternative

`@foldy/stats` · type

Set `alternative` to `"two-sided"` (default), `"less"` or `"greater"` before looking at the result. For differences, `greater` refers to `x - y` or the true group minus the false group. Swapping the two variables in a correlation leaves its sign unchanged.

```ts
import type { Alternative } from "@foldy/stats"
```

## TypeScript

```ts
type Alternative = "two-sided" | "less" | "greater";
```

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

[`TestOptions`](/foldy/docs/reference/stats/TestOptions.md) · [`Stats.tTest`](/foldy/docs/reference/stats/Stats.tTest.md) · [`Stats.fisherExact`](/foldy/docs/reference/stats/Stats.fisherExact.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/inference.ts#L4)
