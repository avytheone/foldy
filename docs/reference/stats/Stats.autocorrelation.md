# Stats.autocorrelation

`@foldy/stats` · function

Sort numeric time keys and compute autocorrelation, partial autocorrelation and a cumulative Ljung–Box diagnostic for each lag.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.autocorrelation(data, options)
data.pipe(Stats.autocorrelation(options))
```

Result `Analysis<Autocorrelation, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Autocorrelation, type AutocorrelationOptions, type LagDiagnostic,
} from "@foldy/stats"

const data = Frame.fromRows([{ t: 1, y: 1 }, { t: 3, y: 3 }, { t: 2, y: 2 }])
const settings: AutocorrelationOptions = { lags: 1, modelDf: 1 }
const read = data.pipe(
  Stats.autocorrelation({ time: $ => $.t, value: $ => $.y, ...settings }),
  Effect.provide(Frame.local),
)
const result: Autocorrelation = await Effect.runPromise(read)
console.log(JSON.stringify(result.lags.map((d: LagDiagnostic) => [d.lag, d.acf, d.pValue])))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Autocorrelation, type AutocorrelationOptions, type LagDiagnostic,
} from "@foldy/stats"

const data = Frame.fromRows([{ t: 1, y: 1 }, { t: 3, y: 3 }, { t: 2, y: 2 }])
const settings: AutocorrelationOptions = { lags: 1, modelDf: 1 }
const read = Stats.autocorrelation(data, { time: $ => $.t, value: $ => $.y, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: Autocorrelation = await Effect.runPromise(read)
console.log(JSON.stringify(result.lags.map((d: LagDiagnostic) => [d.lag, d.acf, d.pValue])))
```

### Expected output of either program

```json
[[1,0,null]]
```

## Behavior

Collects `time` and `value` in memory via the frame executor. Both columns must be complete and finite. Duplicate times, gaps and missing values cause `InvalidObservation`. Dropping periods would change the meaning of a lag.

Use a positive integer `lags` below the sample size. `step` defaults to 1, `modelDf` to 0. A short series gives `InsufficientData`, constant values give `ConstantSample` and an unstable partial-correlation recursion can give `NumericRange`.

## TypeScript

Overload 1

```ts
<A extends object>(options: Options<A, { readonly time: "number"; readonly value: "number"; }, AutocorrelationOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<Autocorrelation, E, R>
```

Overload 2

```ts
<const F extends FieldRoles<{ readonly time: "number"; readonly value: "number"; }>>(options: FieldOptions<{ readonly time: "number"; readonly value: "number"; }, AutocorrelationOptions, F>): <E, R>(input: Frame<FieldRow<F["time" | "value"]>, E, R>) => Analysis<Autocorrelation, E, R>
```

Overload 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly time: "number"; readonly value: "number"; }, AutocorrelationOptions>): Analysis<Autocorrelation, E, R>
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

- [Find the most influential shift](/foldy/docs/examples/stats/weekly-errors.md)
- [Find a weekly pattern in forecast errors](/foldy/docs/examples/forecast/changes.md)

[`AutocorrelationOptions`](/foldy/docs/reference/stats/AutocorrelationOptions.md) · [`Autocorrelation`](/foldy/docs/reference/stats/Autocorrelation.md) · [`LagDiagnostic`](/foldy/docs/reference/stats/LagDiagnostic.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L75)
