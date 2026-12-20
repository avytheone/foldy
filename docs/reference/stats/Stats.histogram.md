# Stats.histogram

`@foldy/stats` · function

Build a group expression for frequency counts. Pass a numeric expression inside `Frame.summarize`. With an optic, pass `field.read($)`.

```ts
import { Stats } from "@foldy/stats"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type HistogramOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: null }, { x: 2 }, { x: 4 }, { x: 5 }])
const bins: HistogramOptions = { breaks: [2, 5], closed: "left", tails: "keep" }
const plan = data.pipe(Frame.summarize($ => ({
  counts: Stats.histogram($.x, bins),
})))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"counts":[0,2,1]}]
```

## Behavior

For breaks [2, 5] the bins are x < 2, 2 ≤ x < 5 and x ≥ 5. All three options are required. Invalid boundaries give `Frame.InvalidPlan` when the reducer is compiled.

Use the local executor. A global empty group gives zero counts. Null contributes nothing. Undefined, nonnumeric or nonfinite inputs can raise `Frame.DataViolation`. Normalize optional fields before aggregation.

## TypeScript

```ts
(value: Expr<Numeric>, { breaks, closed, tails }: HistogramOptions): Expr<readonly number[], "group">
```

### Supporting types

```ts
type Numeric = number | null;
```

### Other import paths

- `import { histogram } from "@foldy/frame/adapter"` · `histogram`

## See also

- [Statistics at Side B](/foldy/docs/stats.md)

- [Count slow shipments](/foldy/docs/examples/stats/lead-times.md)

[`HistogramOptions`](/foldy/docs/reference/stats/HistogramOptions.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L18)
