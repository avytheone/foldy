# Stats.empirical

`@foldy/stats` · function

Keep a sorted sample for repeated probability and observed-quantile queries without choosing a parametric family.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.empirical(data, options)
data.pipe(Stats.empirical(options))
```

Result `Analysis<EmpiricalDistribution, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type EmpiricalDistribution } from "@foldy/stats"

const data = Frame.fromRows([{ x: 2 }, { x: 8 }])
const read = data.pipe(
  Stats.empirical({ value: $ => $.x }),
  Effect.provide(Frame.local),
)
const result: EmpiricalDistribution = await Effect.runPromise(read)
console.log(JSON.stringify([result.cdf(2), result.survival(2), await Effect.runPromise(result.quantile(0.5))]))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type EmpiricalDistribution } from "@foldy/stats"

const data = Frame.fromRows([{ x: 2 }, { x: 8 }])
const read = Stats.empirical(data, { value: $ => $.x }).pipe(
  Effect.provide(Frame.local),
)
const result: EmpiricalDistribution = await Effect.runPromise(read)
console.log(JSON.stringify([result.cdf(2), result.survival(2), await Effect.runPromise(result.quantile(0.5))]))
```

### Expected output of either program

```json
[0.5,0.5,2]
```

## Behavior

One complete observation is enough. `quantile(0.5)` for [2, 8] gives 2. Interpolating the same two values with `Stats.describe` gives a median of 5.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Argument<A, { readonly value: "number"; }, unknown>): <E, R>(input: Frame<A, E, R>) => Analysis<EmpiricalDistribution, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; }>>(options: FieldOptions<{ readonly value: "number"; }, unknown, F>): <E, R>(input: Frame<FieldRow<F["value"]>, E, R>) => Analysis<EmpiricalDistribution, E, R>
```

Overload 3

```ts
<const F extends Focus<number | null>>(field: F): <E, R>(input: Frame<FieldRow<F>, E, R>) => Analysis<EmpiricalDistribution, E, R>
```

Overload 4

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Argument<NoInfer<A>, { readonly value: "number"; }, unknown>): Analysis<EmpiricalDistribution, E, R>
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

- [Demand and distributions](/foldy/docs/distributions.md)

- [Will eight copies last?](/foldy/docs/examples/stats/stock-risk.md)

[`EmpiricalDistribution`](/foldy/docs/reference/stats/EmpiricalDistribution.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`FieldReader`](/foldy/docs/reference/stats/adapter/FieldReader.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/descriptive.ts#L61)
