# Stats.mannWhitney

`@foldy/stats` · function

Compare two independent samples by ranking `value` across both groups. The boolean `group` must contain both true and false.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.mannWhitney(data, options)
data.pipe(Stats.mannWhitney(options))
```

Result `Analysis<MannWhitneyResult, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type MannWhitneyResult, type RankTestOptions, type RankMethod,
} from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const method: RankMethod = "auto"
const settings: RankTestOptions = { method }
const read = data.pipe(
  Stats.mannWhitney({ value: $ => $.x, group: $ => $.flag, ...settings }),
  Effect.provide(Frame.local),
)
const result: MannWhitneyResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.superiority]))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type MannWhitneyResult, type RankTestOptions, type RankMethod,
} from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const method: RankMethod = "auto"
const settings: RankTestOptions = { method }
const read = Stats.mannWhitney(data, { value: $ => $.x, group: $ => $.flag, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: MannWhitneyResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.superiority]))
```

### Expected output of either program

```json
["exact",1]
```

## Behavior

A greater alternative favors higher values in the true group. Differences in shape or spread matter too. Interpret a location shift only with comparable shapes. Zero rank variance prevents asymptotic inference.

`"auto"` chooses exact enumeration through 40 complete rows for Mann–Whitney and 50 nonzero differences for Wilcoxon. Beyond those limits it uses a tie-adjusted normal approximation. Forcing `"exact"` above the limit gives `InvalidArgument`.

`continuity` affects the normal approximation only. It defaults to true for Mann–Whitney and false for Wilcoxon. Exact two-sided p-values double the smaller inclusive tail, capped at 1.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Options<A, { readonly value: "number"; readonly group: "boolean"; }, RankTestOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<MannWhitneyResult, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; readonly group: "boolean"; }>>(options: FieldOptions<{ readonly value: "number"; readonly group: "boolean"; }, RankTestOptions, F>): <E, R>(input: Frame<FieldRow<F["group" | "value"]>, E, R>) => Analysis<MannWhitneyResult, E, R>
```

Overload 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly value: "number"; readonly group: "boolean"; }, RankTestOptions>): Analysis<MannWhitneyResult, E, R>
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

- [Choose a playlist](/foldy/docs/examples/stats/playlists.md)

[`RankTestOptions`](/foldy/docs/reference/stats/RankTestOptions.md) · [`MannWhitneyResult`](/foldy/docs/reference/stats/MannWhitneyResult.md) · [`Stats.independentTTest`](/foldy/docs/reference/stats/Stats.independentTTest.md) · [`Stats.wilcoxon`](/foldy/docs/reference/stats/Stats.wilcoxon.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L80)
