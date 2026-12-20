# Stats.correlation

`@foldy/stats` · function

Estimate the strength of association of `x` and `y` and test against zero. Each row supplies a pair.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.correlation(data, options)
data.pipe(Stats.correlation(options))
```

Result `Analysis<Correlation, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Correlation, type CorrelationOptions, type CorrelationMethod,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const method: CorrelationMethod = "spearman"
const settings: CorrelationOptions = { method }
const read = data.pipe(
  Stats.correlation({ x: $ => $.x, y: $ => $.y, ...settings }),
  Effect.provide(Frame.local),
)
const result: Correlation = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.coefficient]))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Correlation, type CorrelationOptions, type CorrelationMethod,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const method: CorrelationMethod = "spearman"
const settings: CorrelationOptions = { method }
const read = Stats.correlation(data, { x: $ => $.x, y: $ => $.y, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: Correlation = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.coefficient]))
```

### Expected output of either program

```json
["spearman",-1]
```

## Behavior

Pearson (default) measures linear association. Spearman uses average ranks for ties. Kendall’s tau-b compares concordant and discordant pairs, taking ties into account.

Requires at least three complete pairs and variation on both sides. A constant column gives `ConstantSample`. Use `Stats.correlationMatrix` if a null coefficient is preferable.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object>(options: Options<A, { readonly x: "number"; readonly y: "number"; }, CorrelationOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<Correlation, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly x: "number"; readonly y: "number"; }>>(options: FieldOptions<{ readonly x: "number"; readonly y: "number"; }, CorrelationOptions, F>): <E, R>(input: Frame<FieldRow<F["x" | "y"]>, E, R>) => Analysis<Correlation, E, R>
```

Overload 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly x: "number"; readonly y: "number"; }, CorrelationOptions>): Analysis<Correlation, E, R>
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

- [Plays and sales](/foldy/docs/correlation.md)

- [Analyze in-stock prices](/foldy/docs/examples/stats/offer-prices.md)
- [What happened on launch night?](/foldy/docs/examples/stats/audience.md)

[`Correlation`](/foldy/docs/reference/stats/Correlation.md) · [`CorrelationOptions`](/foldy/docs/reference/stats/CorrelationOptions.md) · [`Stats.correlationMatrix`](/foldy/docs/reference/stats/Stats.correlationMatrix.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L76)
