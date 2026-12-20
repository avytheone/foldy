# Stats.chiSquareTest

`@foldy/stats` · function

Test independence of two categorical measurements `row` and `column` with Pearson’s chi-square statistic. Each must have at least two observed categories.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.chiSquareTest(data, options)
data.pipe(Stats.chiSquareTest(options))
```

Result `Analysis<ChiSquareResult, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type ChiSquareResult, type ChiSquareOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: ChiSquareOptions = { maxCells: 4 }
const read = data.pipe(
  Stats.chiSquareTest({ row: $ => $.a, column: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: ChiSquareResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, result.minExpected]))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type ChiSquareResult, type ChiSquareOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: ChiSquareOptions = { maxCells: 4 }
const read = Stats.chiSquareTest(data, { row: $ => $.a, column: $ => $.b, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: ChiSquareResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, result.minExpected]))
```

### Expected output of either program

```json
[1,1.5]
```

## Behavior

The default `maxCells` is 1,000,000. It must be a positive safe integer. Check the product of category counts before allocation. Yates’s continuity correction (`correction: true`) is available only for 2 × 2 tables and defaults to off. Violations yield `InvalidArgument`.

Inspect `minExpected`. Small expected counts can undermine the asymptotic reference. For sparse boolean data consider `Stats.fisherExact`.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Options<A, { readonly row: "category"; readonly column: "category"; }, ChiSquareOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<ChiSquareResult, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly row: "category"; readonly column: "category"; }>>(options: FieldOptions<{ readonly row: "category"; readonly column: "category"; }, ChiSquareOptions, F>): <E, R>(input: Frame<FieldRow<F["row" | "column"]>, E, R>) => Analysis<ChiSquareResult, E, R>
```

Overload 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly row: "category"; readonly column: "category"; }, ChiSquareOptions>): Analysis<ChiSquareResult, E, R>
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

- [Invite a visitor to listen](/foldy/docs/examples/stats/invitations.md)

[`ChiSquareOptions`](/foldy/docs/reference/stats/ChiSquareOptions.md) · [`ChiSquareResult`](/foldy/docs/reference/stats/ChiSquareResult.md) · [`Stats.fisherExact`](/foldy/docs/reference/stats/Stats.fisherExact.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L125)
