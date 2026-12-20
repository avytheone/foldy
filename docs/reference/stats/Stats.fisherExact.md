# Stats.fisherExact

`@foldy/stats` · function

Test association in a 2 × 2 table with fixed margins. Supply two boolean expressions, `group` and `success`. Both groups and both outcomes must occur.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.fisherExact(data, options)
data.pipe(Stats.fisherExact(options))
```

Result `Analysis<FisherExactResult, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type FisherExactResult, type TestOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: TestOptions = { alternative: "greater" }
const read = data.pipe(
  Stats.fisherExact({ group: $ => $.a, success: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: FisherExactResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.observed, result.oddsRatio]))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type FisherExactResult, type TestOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: TestOptions = { alternative: "greater" }
const read = Stats.fisherExact(data, { group: $ => $.a, success: $ => $.b, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: FisherExactResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.observed, result.oddsRatio]))
```

### Expected output of either program

```json
[[[2,1],[1,2]],4]
```

## Behavior

For `"greater"` the alternative favors higher odds of success in the true group. Empty individual cells are valid. A zero row or column total gives `InsufficientData`.

For a two-sided test Foldy sums outcomes no more probable under the null than the observed one. With discrete outcomes this can differ from doubling the smaller tail.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Options<A, { readonly group: "boolean"; readonly success: "boolean"; }, TestOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<FisherExactResult, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly group: "boolean"; readonly success: "boolean"; }>>(options: FieldOptions<{ readonly group: "boolean"; readonly success: "boolean"; }, TestOptions, F>): <E, R>(input: Frame<FieldRow<F["group" | "success"]>, E, R>) => Analysis<FisherExactResult, E, R>
```

Overload 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly group: "boolean"; readonly success: "boolean"; }, TestOptions>): Analysis<FisherExactResult, E, R>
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

[`FisherExactResult`](/foldy/docs/reference/stats/FisherExactResult.md) · [`TestOptions`](/foldy/docs/reference/stats/TestOptions.md) · [`Stats.chiSquareTest`](/foldy/docs/reference/stats/Stats.chiSquareTest.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L90)
