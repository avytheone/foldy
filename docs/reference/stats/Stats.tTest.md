# Stats.tTest

`@foldy/stats` · function

Compare the mean of one numeric `value` with a specified baseline. Use at least two independent complete observations. The estimate is the observed mean.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.tTest(data, options)
data.pipe(Stats.tTest(options))
```

Result `Analysis<TTestResult, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type TTestResult, type TTestOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
const settings: TTestOptions = { nullValue: 2, alternative: "greater" }
const read = data.pipe(
  Stats.tTest({ value: $ => $.x, ...settings }),
  Effect.provide(Frame.local),
)
const result: TTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.estimate, result.pValue, result.confidenceInterval.upper]))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type TTestResult, type TTestOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
const settings: TTestOptions = { nullValue: 2, alternative: "greater" }
const read = Stats.tTest(data, { value: $ => $.x, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: TTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.estimate, result.pValue, result.confidenceInterval.upper]))
```

### Expected output of either program

```json
[2,0.5,null]
```

## Behavior

The finite `nullValue` defaults to 0. `confidence` defaults to 0.95 and lies strictly between 0 and 1. A zero standard error gives `ConstantSample`.

Set `alternative` to `"two-sided"` (default), `"less"` or `"greater"` before looking at the result. For differences, `greater` refers to `x - y` or the true group minus the false group. Swapping the two variables in a correlation leaves its sign unchanged.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Argument<A, { readonly value: "number"; }, TTestOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<TTestResult, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; }>>(options: FieldOptions<{ readonly value: "number"; }, TTestOptions, F>): <E, R>(input: Frame<FieldRow<F["value"]>, E, R>) => Analysis<TTestResult, E, R>
```

Overload 3

```ts
<const F extends Focus<number | null>>(field: F): <E, R>(input: Frame<FieldRow<F>, E, R>) => Analysis<TTestResult, E, R>
```

Overload 4

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Argument<NoInfer<A>, { readonly value: "number"; }, TTestOptions>): Analysis<TTestResult, E, R>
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

- [Is the gain large enough?](/foldy/docs/mean-tests.md)

[`TTestOptions`](/foldy/docs/reference/stats/TTestOptions.md) · [`TTestResult`](/foldy/docs/reference/stats/TTestResult.md) · [`Stats.pairedTTest`](/foldy/docs/reference/stats/Stats.pairedTTest.md) · [`Stats.independentTTest`](/foldy/docs/reference/stats/Stats.independentTTest.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`FieldReader`](/foldy/docs/reference/stats/adapter/FieldReader.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L58)
