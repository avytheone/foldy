# Frame.quantile

`@foldy/frame` · function

Estimate a quantile within a summary or execute one scalar query on a series. Choose the rank convention explicitly.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.quantile($.x, p, { method: "linear" })
Frame.quantile(series, p, options)
series.pipe(Frame.quantile(p, options))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: Frame.Series<number | null> = Frame.fromValues([0, null, 4])
const options = { method: "linear", empty: "null" } satisfies Frame.QuantileOptions
const median = data.pipe(Frame.quantile(0.5, options))
console.log(JSON.stringify(
  await Effect.runPromise(median.pipe(Effect.provide(Frame.local))),
))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: Frame.Series<number | null> = Frame.fromValues([0, null, 4])
const options = { method: "linear", empty: "null" } satisfies Frame.QuantileOptions
const median = Frame.quantile(data, 0.5, options)
console.log(JSON.stringify(
  await Effect.runPromise(median.pipe(Effect.provide(Frame.local))),
))
```

### Expected output of either program

```json
2
```

## Behavior

Specify `method`. For `"linear"`, interpolate at position `p × (n − 1)` in zero-based sorted order. For `"nearestRank"`, choose observation `ceil(p × n)` counting from one, with the minimum at zero. For [0, 4], the median is 2 with linear interpolation and 0 with nearest rank.

The group form defaults to `empty: "null"`. A series requires that option explicitly. Missing observations are skipped. An empty sample yields null.

The first form builds a group expression. A series gives an Effect requiring `Frame.Executor` plus the source services. Use `Frame.local`. Interior quantiles keep and sort observations. The endpoints need only extrema.

The probability must be finite in [0, 1], or validation fails with `Frame.InvalidPlan`. NaN observations and interpolation between opposite infinities give `Frame.DataViolation`.

## TypeScript

Overload 1

```ts
(value: Expr<number | null | undefined>, p: number, options: QuantileOptions): Expr<number | null, "group">
```

Overload 2

```ts
(p: number, options: Options): <E, R>(self: Series<number | null, E, R>) => Result<E, R>
```

Overload 3

```ts
<E, R>(input: Series<number | null, E, R>, p: number, options: Options): Result<E, R>
```

### Supporting types

```ts
type Options = QuantileOptions & {
    readonly empty: "null";
};
```

```ts
type Result<E, R> = Effect.Effect<number | null, E | FrameError, R | Executor>;
```

### Other import paths

- `import type { quantile } from "@foldy/frame/adapter"` · `typeof quantile`

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

- [How long do deliveries take?](/foldy/docs/examples/frame/quantile.md)
- [Count slow shipments](/foldy/docs/examples/stats/lead-times.md)
- [Allow a statistic, deny an export](/foldy/docs/examples/frame/executor-errors.md)

[`Frame.QuantileOptions`](/foldy/docs/reference/frame/Frame.QuantileOptions.md) · [`Frame.series`](/foldy/docs/reference/frame/Frame.series.md) · [`Frame.fromValues`](/foldy/docs/reference/frame/Frame.fromValues.md) · [`Stats.empirical`](/foldy/docs/reference/stats/Stats.empirical.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.Series`](/foldy/docs/reference/frame/Frame.Series-type.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/series.ts#L42)
