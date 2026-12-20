# Frame.mean

`@foldy/frame` · function

Compute the arithmetic mean. Each known observation has the same weight.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.mean($.x)
```

Result `Frame.Expr<number | null, "group">`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([
  { x: 0, y: 1 }, { x: 4, y: 3 }, { x: null, y: 7 },
])
const plan = data.pipe(Frame.summarize($ => ({
  result: Frame.mean($.x),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":2}]
```

## Behavior

Zero participates. Null, undefined and absent fields are skipped. No known observations, including an empty global input, gives null. A nonfinite participating number fails with `Frame.DataViolation` (rule `non-finite-aggregate-input`).

In the example the divisor is two, including zero and excluding the missing reading. To combine several group means, weight each by its own number of known observations.

## TypeScript

```ts
(value: Expr<Measurement>): Expr<Numeric, "group">
```

### Supporting types

```ts
type Measurement = Numeric | undefined;
```

```ts
type Numeric = number | null;
```

### Other import paths

- `import type { mean } from "@foldy/frame/adapter"` · `typeof mean`

## Troubleshooting

- [`non-finite-aggregate-input`](/foldy/docs/troubleshooting/#non-finite-aggregate-input) — A reduction requiring finite numbers received NaN or infinity. Check participating cells and generated features.

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

- [A booth takes the place of a shelf](/foldy/docs/examples/stats/pilot.md)
- [Check the forecast on later shifts](/foldy/docs/examples/stats/holdout.md)

[`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.weightedMean`](/foldy/docs/reference/frame/Frame.weightedMean.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L57)
