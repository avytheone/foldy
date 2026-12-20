# Stats.pairedTTest

`@foldy/stats` · function

Test the mean within-row difference `x - y`. Put both measurements for the same unit on a single row. Two complete pairs are the minimum.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.pairedTTest(data, options)
data.pipe(Stats.pairedTTest(options))
```

Result `Analysis<TTestResult, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"

const Pair = Schema.Struct({
  after: Schema.Number, before: Schema.NullOr(Schema.Number),
}).pipe(Selection.withOptics)
const data = Frame.fromRows([
  { after: 4, before: 1 }, { after: 5, before: 4 },
  { after: 2, before: 2 }, { after: 3, before: null },
], { schema: Pair })
const read = data.pipe(
  Stats.pairedTTest({ x: Pair.optic("after"), y: Pair.optic("before") }),
  Effect.provide(Frame.local),
)
const { n, dropped, estimate, pValue } = await Effect.runPromise(read)
console.log(JSON.stringify({ n, dropped, estimate: estimate.toFixed(3), p: pValue.toFixed(3) }))
```

### Direct call

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"

const Pair = Schema.Struct({
  after: Schema.Number, before: Schema.NullOr(Schema.Number),
}).pipe(Selection.withOptics)
const data = Frame.fromRows([
  { after: 4, before: 1 }, { after: 5, before: 4 },
  { after: 2, before: 2 }, { after: 3, before: null },
], { schema: Pair })
const read = Stats.pairedTTest(data, { x: Pair.optic("after"), y: Pair.optic("before") }).pipe(
  Effect.provide(Frame.local),
)
const { n, dropped, estimate, pValue } = await Effect.runPromise(read)
console.log(JSON.stringify({ n, dropped, estimate: estimate.toFixed(3), p: pValue.toFixed(3) }))
```

### Expected output of either program

```json
{"n":3,"dropped":1,"estimate":"1.333","p":"0.270"}
```

## Behavior

A missing measurement removes its pair under the default policy. Constant differences give zero standard error even if the two individual columns vary.

The finite `nullValue` defaults to 0. `confidence` defaults to 0.95 and lies strictly between 0 and 1. A zero standard error gives `ConstantSample`.

Set `alternative` to `"two-sided"` (default), `"less"` or `"greater"` before looking at the result. For differences, `greater` refers to `x - y` or the true group minus the false group. Swapping the two variables in a correlation leaves its sign unchanged.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Options<A, { readonly x: "number"; readonly y: "number"; }, TTestOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<TTestResult, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly x: "number"; readonly y: "number"; }>>(options: FieldOptions<{ readonly x: "number"; readonly y: "number"; }, TTestOptions, F>): <E, R>(input: Frame<FieldRow<F["x" | "y"]>, E, R>) => Analysis<TTestResult, E, R>
```

Overload 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly x: "number"; readonly y: "number"; }, TTestOptions>): Analysis<TTestResult, E, R>
```

The shared type also has an uncallable field shorthand (`field: never`). Use options.

### Supporting types

```ts
type Options<A extends object, S extends Kinds, O> = Selectors<A, S> & SampleOptions & O;
```

```ts
type Kinds = Readonly<Record<string, keyof Values>>;
```

```ts
interface Values {
    number: number;
    boolean: boolean;
    category: Category;
    binary: number | boolean;
    count: number;
    positive: number;
    nonnegative: number;
    fraction: number;
}
```

```ts
type Selectors<A extends object, S extends Kinds> = {
    readonly [K in keyof S]: Column<A, Values[S[K]]>;
};
```

```ts
type FieldRoles<S extends Kinds> = {
    readonly [K in keyof S]: Focus<Values[S[K]] | null>;
};
```

```ts
type FieldOptions<S, O, F> = F & SampleOptions & O & Record<Exclude<keyof F, keyof S | keyof SampleOptions | keyof O>, never>;
```

## See also

- [Is the gain large enough?](/foldy/docs/mean-tests.md)

- [Does the booth pay for itself?](/foldy/docs/examples/stats/paired-sales.md)

[`TTestOptions`](/foldy/docs/reference/stats/TTestOptions.md) · [`TTestResult`](/foldy/docs/reference/stats/TTestResult.md) · [`Stats.wilcoxon`](/foldy/docs/reference/stats/Stats.wilcoxon.md) · [`Stats.independentTTest`](/foldy/docs/reference/stats/Stats.independentTTest.md) · [`Selection.withOptics`](/foldy/docs/reference/frame/selection/Selection.withOptics.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L63)
