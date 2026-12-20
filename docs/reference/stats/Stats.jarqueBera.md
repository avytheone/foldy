# Stats.jarqueBera

`@foldy/stats` · function

Check whether skewness and excess kurtosis of `value` depart from their normal reference values. Use four or more complete observations with nonzero spread.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.jarqueBera(data, options)
data.pipe(Stats.jarqueBera(options))
```

Result `Analysis<JarqueBeraResult, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type JarqueBeraResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = data.pipe(
  Stats.jarqueBera({ value: $ => $.x }),
  Effect.provide(Frame.local),
)
const result: JarqueBeraResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.n, Number(result.skewness.toFixed(2))]))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type JarqueBeraResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = Stats.jarqueBera(data, { value: $ => $.x }).pipe(
  Effect.provide(Frame.local),
)
const result: JarqueBeraResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.n, Number(result.skewness.toFixed(2))]))
```

### Expected output of either program

```json
[4,0]
```

## Behavior

A constant sample yields `ConstantSample`. The p-value uses a large-sample approximation. Inspect a plot too, since different shapes can have similar moments.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Argument<A, { readonly value: "number"; }, unknown>): <E, R>(input: Frame<A, E, R>) => Analysis<JarqueBeraResult, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; }>>(options: FieldOptions<{ readonly value: "number"; }, unknown, F>): <E, R>(input: Frame<FieldRow<F["value"]>, E, R>) => Analysis<JarqueBeraResult, E, R>
```

Overload 3

```ts
<const F extends Focus<number | null>>(field: F): <E, R>(input: Frame<FieldRow<F>, E, R>) => Analysis<JarqueBeraResult, E, R>
```

Overload 4

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Argument<NoInfer<A>, { readonly value: "number"; }, unknown>): Analysis<JarqueBeraResult, E, R>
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

- [Which week moved the line?](/foldy/docs/diagnostics.md)

[`JarqueBeraResult`](/foldy/docs/reference/stats/JarqueBeraResult.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Stats.kolmogorovSmirnov`](/foldy/docs/reference/stats/Stats.kolmogorovSmirnov.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`FieldReader`](/foldy/docs/reference/stats/adapter/FieldReader.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/groups.ts#L51)
