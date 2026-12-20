# Stats.independentTTest

`@foldy/stats` · function

Compare means of two independent groups. `group` must be boolean. The estimate is the mean of `value` for true minus the mean for false.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.independentTTest(data, options)
data.pipe(Stats.independentTTest(options))
```

Result `Analysis<IndependentTTestResult, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type IndependentTTestResult, type IndependentTTestOptions,
} from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const settings: IndependentTTestOptions = { variance: "welch" }
const read = data.pipe(
  Stats.independentTTest({ value: $ => $.x, group: $ => $.flag, ...settings }),
  Effect.provide(Frame.local),
)
const result: IndependentTTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.estimate]))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type IndependentTTestResult, type IndependentTTestOptions,
} from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const settings: IndependentTTestOptions = { variance: "welch" }
const read = Stats.independentTTest(data, { value: $ => $.x, group: $ => $.flag, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: IndependentTTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.estimate]))
```

### Expected output of either program

```json
["welch",3]
```

## Behavior

Use `variance: "welch"` (default) to allow different variances. `"pooled"` assumes equal variances and uses n₁ + n₂ − 2 degrees of freedom. Both need at least two observations per group.

The finite `nullValue` defaults to 0. `confidence` defaults to 0.95 and lies strictly between 0 and 1. A zero standard error gives `ConstantSample`.

Set `alternative` to `"two-sided"` (default), `"less"` or `"greater"` before looking at the result. For differences, `greater` refers to `x - y` or the true group minus the false group. Swapping the two variables in a correlation leaves its sign unchanged.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Options<A, { readonly value: "number"; readonly group: "boolean"; }, IndependentTTestOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<IndependentTTestResult, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; readonly group: "boolean"; }>>(options: FieldOptions<{ readonly value: "number"; readonly group: "boolean"; }, IndependentTTestOptions, F>): <E, R>(input: Frame<FieldRow<F["group" | "value"]>, E, R>) => Analysis<IndependentTTestResult, E, R>
```

Overload 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly value: "number"; readonly group: "boolean"; }, IndependentTTestOptions>): Analysis<IndependentTTestResult, E, R>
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

- [Choose a playlist](/foldy/docs/examples/stats/playlists.md)

[`IndependentTTestOptions`](/foldy/docs/reference/stats/IndependentTTestOptions.md) · [`IndependentTTestResult`](/foldy/docs/reference/stats/IndependentTTestResult.md) · [`Stats.pairedTTest`](/foldy/docs/reference/stats/Stats.pairedTTest.md) · [`Stats.mannWhitney`](/foldy/docs/reference/stats/Stats.mannWhitney.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L80)
