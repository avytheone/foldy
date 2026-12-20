# Stats.describe

`@foldy/stats` · function

Describe one numeric measurement with location, spread and shape statistics. Read `n` and `dropped` before comparing two summaries.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.describe(data, options)
data.pipe(Stats.describe(options))
```

Result `Analysis<Description, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Description, type DescribeOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: null }, { x: 5 }])
const settings: DescribeOptions = { ddof: 1 }
const read = data.pipe(
  Stats.describe({ value: $ => $.x, ...settings }),
  Effect.provide(Frame.local),
)
const result: Description = await Effect.runPromise(read)
console.log(JSON.stringify({ n: result.n, mean: result.mean, variance: result.variance }))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Description, type DescribeOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: null }, { x: 5 }])
const settings: DescribeOptions = { ddof: 1 }
const read = Stats.describe(data, { value: $ => $.x, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: Description = await Effect.runPromise(read)
console.log(JSON.stringify({ n: result.n, mean: result.mean, variance: result.variance }))
```

### Expected output of either program

```json
{"n":2,"mean":3,"variance":8}
```

## Behavior

`ddof` is a nonnegative safe integer. The divisor is `n - ddof`. Use the default 1 for a sample estimate or 0 to describe the entire observed population.

At least one complete observation is required. With `n <= ddof` the mean and quartiles remain available but variance, standard deviation and standard error are null. Quartiles interpolate between neighboring sorted values.

Pass `{ value: $ => $.x }`, `{ value: field, ddof: 0 }` or just a numeric field optic. The frame type supplies the selector’s row type.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Argument<A, { readonly value: "number"; }, DescribeOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<Description, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; }>>(options: FieldOptions<{ readonly value: "number"; }, DescribeOptions, F>): <E, R>(input: Frame<FieldRow<F["value"]>, E, R>) => Analysis<Description, E, R>
```

Overload 3

```ts
<const F extends Focus<number | null>>(field: F): <E, R>(input: Frame<FieldRow<F>, E, R>) => Analysis<Description, E, R>
```

Overload 4

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Argument<NoInfer<A>, { readonly value: "number"; }, DescribeOptions>): Analysis<Description, E, R>
```

### Supporting types

```ts
type Argument<A extends object, S extends Kinds, O> = Options<A, S, O> | Shorthand<S, O, FieldReader<Selector<A, number>>>;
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
type Options<A extends object, S extends Kinds, O> = Selectors<A, S> & SampleOptions & O;
```

```ts
type Selectors<A extends object, S extends Kinds> = {
    readonly [K in keyof S]: Column<A, Values[S[K]]>;
};
```

```ts
type Shorthand<S, O, F> = [
    { readonly value: "number"; },
    {}
] extends [
    S,
    O
] ? F : never;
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

- [Describe a sample with missing readings](/foldy/docs/describe-sample.md)

- [Analyze in-stock prices](/foldy/docs/examples/stats/offer-prices.md)
- [A booth takes the place of a shelf](/foldy/docs/examples/stats/pilot.md)
- [Stop the series at day 70](/foldy/docs/examples/forecast/week-11.md)

[`DescribeOptions`](/foldy/docs/reference/stats/DescribeOptions.md) · [`Description`](/foldy/docs/reference/stats/Description.md) · [`Stats.empirical`](/foldy/docs/reference/stats/Stats.empirical.md) · [`Stats.histogram`](/foldy/docs/reference/stats/Stats.histogram.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`FieldReader`](/foldy/docs/reference/stats/adapter/FieldReader.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/descriptive.ts#L31)
