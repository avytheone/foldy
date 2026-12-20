# Stats.binomialTest

`@foldy/stats` · function

Test a success probability against a fixed `probability`. Supply a boolean `success` for each independent trial. One complete trial suffices.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.binomialTest(data, options)
data.pipe(Stats.binomialTest(options))
```

Result `Analysis<BinomialTestResult, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type BinomialTestResult, type BinomialTestOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: BinomialTestOptions = { probability: 0.5 }
const read = data.pipe(
  Stats.binomialTest({ success: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: BinomialTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.successes, result.proportion]))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type BinomialTestResult, type BinomialTestOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: BinomialTestOptions = { probability: 0.5 }
const read = Stats.binomialTest(data, { success: $ => $.b, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: BinomialTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.successes, result.proportion]))
```

### Expected output of either program

```json
[3,0.5]
```

## Behavior

For a two-sided test Foldy sums outcomes no more probable under the null than the observed one. With discrete outcomes this can differ from doubling the smaller tail.

Set `alternative` to `"two-sided"` (default), `"less"` or `"greater"` before looking at the result. For differences, `greater` refers to `x - y` or the true group minus the false group. Swapping the two variables in a correlation leaves its sign unchanged.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Options<A, { readonly success: "boolean"; }, BinomialTestOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<BinomialTestResult, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly success: "boolean"; }>>(options: FieldOptions<{ readonly success: "boolean"; }, BinomialTestOptions, F>): <E, R>(input: Frame<FieldRow<F["success"]>, E, R>) => Analysis<BinomialTestResult, E, R>
```

Overload 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly success: "boolean"; }, BinomialTestOptions>): Analysis<BinomialTestResult, E, R>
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

- [Invitations and purchases](/foldy/docs/proportions.md)

[`BinomialTestOptions`](/foldy/docs/reference/stats/BinomialTestOptions.md) · [`BinomialTestResult`](/foldy/docs/reference/stats/BinomialTestResult.md) · [`Stats.fisherExact`](/foldy/docs/reference/stats/Stats.fisherExact.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L42)
