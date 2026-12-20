# Stats.kruskalWallis

`@foldy/stats` · function

Compare independent groups by their pooled ranks. Supply a numeric `value` and at least two observed `group` labels.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.kruskalWallis(data, options)
data.pipe(Stats.kruskalWallis(options))
```

Result `Analysis<KruskalWallisResult, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type KruskalWallisResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = data.pipe(
  Stats.kruskalWallis({ value: $ => $.x, group: $ => $.flag }),
  Effect.provide(Frame.local),
)
const result: KruskalWallisResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, Number(result.statistic.toFixed(2))]))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type KruskalWallisResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = Stats.kruskalWallis(data, { value: $ => $.x, group: $ => $.flag }).pipe(
  Effect.provide(Frame.local),
)
const result: KruskalWallisResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, Number(result.statistic.toFixed(2))]))
```

### Expected output of either program

```json
[1,2.4]
```

## Behavior

The statistic adjusts for ties. If every value is equal the test fails with `ConstantSample`. Its chi-square approximation can be poor for small groups.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Options<A, { readonly value: "number"; readonly group: "category"; }, unknown>): <E, R>(input: Frame<A, E, R>) => Analysis<KruskalWallisResult, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; readonly group: "category"; }>>(options: FieldOptions<{ readonly value: "number"; readonly group: "category"; }, unknown, F>): <E, R>(input: Frame<FieldRow<F["group" | "value"]>, E, R>) => Analysis<KruskalWallisResult, E, R>
```

Overload 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly value: "number"; readonly group: "category"; }, unknown>): Analysis<KruskalWallisResult, E, R>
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

[`KruskalWallisResult`](/foldy/docs/reference/stats/KruskalWallisResult.md) · [`Stats.anova`](/foldy/docs/reference/stats/Stats.anova.md) · [`Stats.mannWhitney`](/foldy/docs/reference/stats/Stats.mannWhitney.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L114)
