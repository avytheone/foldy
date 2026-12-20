# Stats.bootstrapMean

`@foldy/stats` · function

Resample whole clusters to estimate a percentile interval for a row-weighted mean. If one device sends ten readings, its ten readings travel together on every draw.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.bootstrapMean(rows, options)
Stats.bootstrapMean(data, options)
data.pipe(Stats.bootstrapMean(options))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type FrameBootstrapMeanResult, type FrameBootstrapMeanOptions, type Category,
} from "@foldy/stats"

const data = Frame.fromRows<{ a: Category, x: number }>([
  { a: true, x: 1 }, { a: true, x: 3 }, { a: false, x: 5 },
])
const options: FrameBootstrapMeanOptions<Frame.Row<typeof data>> = {
  value: $ => $.x, clusterBy: $ => $.a,
  resamples: 100, random: { seed: 3 },
}
const read = data.pipe(
  Stats.bootstrapMean(options),
  Effect.provide(Frame.local),
)
const result: FrameBootstrapMeanResult = await Effect.runPromise(read)
console.log(JSON.stringify(result))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type FrameBootstrapMeanResult, type FrameBootstrapMeanOptions, type Category,
} from "@foldy/stats"

const data = Frame.fromRows<{ a: Category, x: number }>([
  { a: true, x: 1 }, { a: true, x: 3 }, { a: false, x: 5 },
])
const options: FrameBootstrapMeanOptions<Frame.Row<typeof data>> = {
  value: $ => $.x, clusterBy: $ => $.a,
  resamples: 100, random: { seed: 3 },
}
const read = Stats.bootstrapMean(data, options).pipe(
  Effect.provide(Frame.local),
)
const result: FrameBootstrapMeanResult = await Effect.runPromise(read)
console.log(JSON.stringify(result))
```

### Expected output of either program

```json
{"mean":3,"lower":2,"upper":5,"n":3,"dropped":0,"clusters":2}
```

## Behavior

By default each resample makes as many draws as there are distinct clusters, with replacement. Override the number of draws with a positive `sampling.count`. `resamples` defaults to 5000 and ranges from 1 to 4,294,967,295. Set `interval.confidence` strictly between 0 and 1 (default 0.95). The interval uses linearly interpolated percentiles.

Clusters are indexed in order of first appearance. Keep row order, options and `random.seed` fixed to reproduce the interval. The local xorshift32 generator uses a nonzero unsigned 32-bit seed (default 1), independent of Effect’s Random service.

Frames return `Analysis` with sample counts and standard missing-value controls. For a frame, a valid cluster key can be a string, a finite number, a boolean or a bigint. For arrays use row readers with string or finite numeric keys. The array overload returns an Effect requiring no executor. Both paths need at least one observation. Malformed options yield `InvalidArgument`.

## TypeScript

Overload 1

```ts
<I extends Input>(options: Options<I>): (input: I) => Output<I>
```

Overload 2

```ts
<V extends Focus<number | null>, G extends Focus<Category | null>>(options: Omit<FrameBootstrapMeanOptions<object>, "value" | "clusterBy"> & { readonly value: V; readonly clusterBy: G; }): <I extends FieldInput<V, G>>(input: I) => Output<I>
```

Overload 3

```ts
<Row extends object>(options: WithFields<BootstrapMeanOptions<Row>>): (rows: readonly Row[]) => Effect.Effect<BootstrapMeanResult, StatsError>
```

Overload 4

```ts
<Row extends object>(rows: readonly Row[], options: WithFields<BootstrapMeanOptions<Row>>): Effect.Effect<BootstrapMeanResult, StatsError>
```

Overload 5

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: WithFields<FrameBootstrapMeanOptions<NoInfer<A>>>): Analysis<FrameBootstrapMeanResult, E, R>
```

### Supporting types

```ts
type Input = Frame<object, unknown, unknown> | readonly object[];
```

```ts
type Options<I extends Input> = I extends readonly (infer Row extends object)[] ? WithFields<BootstrapMeanOptions<Row>> : WithFields<FrameBootstrapMeanOptions<Frame.Row<I>>>;
```

```ts
type Output<I extends Input> = I extends Frame<object, infer E, infer R> ? Analysis<FrameBootstrapMeanResult, E, R> : Effect.Effect<BootstrapMeanResult, StatsError>;
```

```ts
type FieldInput<V extends Focus<number | null>, G extends Focus<Category | null>> = Frame<FieldRow<V | G>, unknown, unknown> | readonly (FieldRow<V | G> & Record<V["name"], number> & Record<G["name"], string | number>)[];
```

## See also

- [Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

- [Analyze in-stock prices](/foldy/docs/examples/stats/offer-prices.md)
- [Can we rely on a promotion?](/foldy/docs/examples/stats/weekly-interval.md)
- [Verify four data sources](/foldy/docs/examples/stats/source-parity.md)

[`BootstrapMeanOptions`](/foldy/docs/reference/stats/BootstrapMeanOptions.md) · [`FrameBootstrapMeanOptions`](/foldy/docs/reference/stats/FrameBootstrapMeanOptions.md) · [`FrameBootstrapMeanResult`](/foldy/docs/reference/stats/FrameBootstrapMeanResult.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`BootstrapMeanResult`](/foldy/docs/reference/stats/BootstrapMeanResult.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/bootstrap.ts#L251)
