# Stats.wilcoxon

`@foldy/stats` · function

Test signed ranks of paired differences `x - y`. Rank the absolute nonzero differences and compare the rank sums by sign.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.wilcoxon(data, options)
data.pipe(Stats.wilcoxon(options))
```

Result `Analysis<WilcoxonResult, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type WilcoxonResult } from "@foldy/stats"

const data = Frame.fromRows([{ x: 4, y: 1 }, { x: 5, y: 4 }, { x: 2, y: 2 }])
const read = data.pipe(
  Stats.wilcoxon({ x: $ => $.x, y: $ => $.y }),
  Effect.provide(Frame.local),
)
const result: WilcoxonResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.zeros, result.statistic]))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type WilcoxonResult } from "@foldy/stats"

const data = Frame.fromRows([{ x: 4, y: 1 }, { x: 5, y: 4 }, { x: 2, y: 2 }])
const read = Stats.wilcoxon(data, { x: $ => $.x, y: $ => $.y }).pipe(
  Effect.provide(Frame.local),
)
const result: WilcoxonResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.zeros, result.statistic]))
```

### Expected output of either program

```json
["exact",1,0]
```

## Behavior

Pairs with equal values count toward `n` and `zeros` but do not enter the ranking. At least one nonzero difference is required. A location interpretation assumes symmetric differences.

`"auto"` chooses exact enumeration through 40 complete rows for Mann–Whitney and 50 nonzero differences for Wilcoxon. Beyond those limits it uses a tie-adjusted normal approximation. Forcing `"exact"` above the limit gives `InvalidArgument`.

`continuity` affects the normal approximation only. It defaults to true for Mann–Whitney and false for Wilcoxon. Exact two-sided p-values double the smaller inclusive tail, capped at 1.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Options<A, { readonly x: "number"; readonly y: "number"; }, RankTestOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<WilcoxonResult, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly x: "number"; readonly y: "number"; }>>(options: FieldOptions<{ readonly x: "number"; readonly y: "number"; }, RankTestOptions, F>): <E, R>(input: Frame<FieldRow<F["x" | "y"]>, E, R>) => Analysis<WilcoxonResult, E, R>
```

Overload 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly x: "number"; readonly y: "number"; }, RankTestOptions>): Analysis<WilcoxonResult, E, R>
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

- [Comparing playlists](/foldy/docs/groups-and-ranks.md)

- [Does the booth pay for itself?](/foldy/docs/examples/stats/paired-sales.md)

[`RankTestOptions`](/foldy/docs/reference/stats/RankTestOptions.md) · [`WilcoxonResult`](/foldy/docs/reference/stats/WilcoxonResult.md) · [`Stats.pairedTTest`](/foldy/docs/reference/stats/Stats.pairedTTest.md) · [`Stats.mannWhitney`](/foldy/docs/reference/stats/Stats.mannWhitney.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L96)
