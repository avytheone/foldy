# Stats.kolmogorovSmirnov

`@foldy/stats` · function

Compare the empirical CDF of `value` to a specified continuous `distribution`. The two-sided statistic is their largest vertical separation.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.kolmogorovSmirnov(data, options)
data.pipe(Stats.kolmogorovSmirnov(options))
```

Result `Analysis<KolmogorovSmirnovResult, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Distribution, Stats, type KolmogorovSmirnovOptions, type KolmogorovSmirnovResult,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: -1 }, { x: 0 }, { x: 1 }])
const read = Effect.gen(function* () {
  const law: KolmogorovSmirnovOptions = { distribution: yield* Distribution.normal() }
  return yield* Stats.kolmogorovSmirnov(data, { value: $ => $.x, ...law })
})
const result: KolmogorovSmirnovResult =
  await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([result.method, result.ties]))
```

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Distribution, Stats, type KolmogorovSmirnovOptions, type KolmogorovSmirnovResult,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: -1 }, { x: 0 }, { x: 1 }])
const read = Effect.gen(function* () {
  const law: KolmogorovSmirnovOptions = { distribution: yield* Distribution.normal() }
  return yield* data.pipe(Stats.kolmogorovSmirnov({ value: $ => $.x, ...law }))
})
const result: KolmogorovSmirnovResult =
  await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([result.method, result.ties]))
```

### Expected output of either program

```json
["asymptotic",false]
```

## Behavior

Needs at least one observation. The p-value is asymptotic and assumes a fixed reference. Fitting the reference on these same rows or observing ties invalidates the usual calibration.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Options<A, { readonly value: "number"; }, KolmogorovSmirnovOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<KolmogorovSmirnovResult, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; }>>(options: FieldOptions<{ readonly value: "number"; }, KolmogorovSmirnovOptions, F>): <E, R>(input: Frame<FieldRow<F["value"]>, E, R>) => Analysis<KolmogorovSmirnovResult, E, R>
```

Overload 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly value: "number"; }, KolmogorovSmirnovOptions>): Analysis<KolmogorovSmirnovResult, E, R>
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

- [Which week moved the line?](/foldy/docs/diagnostics.md)

[`KolmogorovSmirnovOptions`](/foldy/docs/reference/stats/KolmogorovSmirnovOptions.md) · [`KolmogorovSmirnovResult`](/foldy/docs/reference/stats/KolmogorovSmirnovResult.md) · [`Stats.empirical`](/foldy/docs/reference/stats/Stats.empirical.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L33)
