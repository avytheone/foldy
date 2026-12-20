# Frame.correlation

`@foldy/frame` · function

Compute Pearson’s correlation coefficient over complete pairs. For a test or a rank correlation use `Stats.correlation`.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.correlation($.x, $.y)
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
  result: Frame.correlation($.x, $.y),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":1}]
```

## Behavior

Keep only complete pairs. A missing field on either side removes the pair from both means. Empty or all-incomplete input yields null. A nonfinite participating number causes `Frame.DataViolation`. These are aggregate expressions. Use a separate projection to manipulate the result as a row.

Fewer than two pairs or zero spread on either side gives null. Two distinct pairs give an absolute correlation of one by construction. The example demonstrates that edge case.

## TypeScript

```ts
(x: Expr<Measurement>, y: Expr<Measurement>): Expr<Numeric, "group">
```

### Supporting types

```ts
type Measurement = Numeric | undefined;
```

```ts
type Numeric = number | null;
```

### Other import paths

- `import type { correlation } from "@foldy/frame/adapter"` · `typeof correlation`

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

[`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.covariance`](/foldy/docs/reference/frame/Frame.covariance.md) · [`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/agg.ts#L79)
