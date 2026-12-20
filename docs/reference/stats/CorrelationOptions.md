# CorrelationOptions

`@foldy/stats` · type

Choose the coefficient, the direction of the test against zero (default two-sided) and the confidence level (default 0.95).

```ts
import type { CorrelationOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface CorrelationOptions extends ConfidenceOptions {
    readonly method?: CorrelationMethod;
}
```

```ts
confidence?: number
alternative?: Alternative
```

- [`CorrelationOptions.method`](/foldy/docs/reference/stats/CorrelationOptions/#member-method) — Pearson for linear association, Spearman for average ranks or Kendall’s tau-b for ordered pairs. Default `"pearson"`.
- [`CorrelationOptions.confidence`](/foldy/docs/reference/stats/CorrelationOptions/#member-confidence) — Level strictly between 0 and 1. Only Pearson with four or more complete pairs returns a Fisher interval. Otherwise `confidenceInterval` is `null`. Default `0.95`.
- [`CorrelationOptions.alternative`](/foldy/docs/reference/stats/CorrelationOptions/#member-alternative) — Use `greater` for positive association and `less` for negative association. Exchanging x and y preserves the direction. Default `"two-sided"`.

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

Pearson (default) measures linear association. Spearman uses average ranks for ties. Kendall’s tau-b compares concordant and discordant pairs, taking ties into account.

## See also

- [Plays and sales](/foldy/docs/correlation.md)

[`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md) · [`CorrelationMethod`](/foldy/docs/reference/stats/CorrelationMethod.md) · [`ConfidenceOptions`](/foldy/docs/reference/stats/ConfidenceOptions.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L16)
