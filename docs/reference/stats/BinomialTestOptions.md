# BinomialTestOptions

`@foldy/stats` · type

`probability` is required and includes 0 and 1. The confidence level excludes both endpoints and defaults to 0.95. Invalid settings yield `InvalidArgument`.

```ts
import type { BinomialTestOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface BinomialTestOptions extends ConfidenceOptions {
    readonly probability: number;
}
```

```ts
confidence?: number
alternative?: Alternative
```

- [`BinomialTestOptions.probability`](/foldy/docs/reference/stats/BinomialTestOptions/#member-probability) — Hypothesized probability of success between 0 and 1 inclusive.
- [`BinomialTestOptions.confidence`](/foldy/docs/reference/stats/BinomialTestOptions/#member-confidence) — Confidence level strictly between 0 and 1. Default `0.95`.
- [`BinomialTestOptions.alternative`](/foldy/docs/reference/stats/BinomialTestOptions/#member-alternative) — Choose `less` or `greater` for a prespecified directional test. Choose the direction before reading the outcomes. Default `"two-sided"`.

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

[`Stats.binomialTest`](/foldy/docs/reference/stats/Stats.binomialTest.md) · [`ConfidenceOptions`](/foldy/docs/reference/stats/ConfidenceOptions.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L8)
