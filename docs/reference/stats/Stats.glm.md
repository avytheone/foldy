# Stats.glm

`@foldy/stats` · function

Fit a generalized linear model for binary events or counts. Keep `family` literal to constrain the response type and later prediction options.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.glm(data, options)
data.pipe(Stats.glm(options))
```

Result `Analysis<GlmFit<A, K, F>, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type GlmFit, type GlmOptions, type GlmFamily } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const family = "poisson" satisfies GlmFamily
const options: GlmOptions<Row, "size", typeof family> = {
  family, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = data.pipe(
  Stats.glm(options),
  Effect.provide(Frame.local),
)
const result: GlmFit<Row, "size", typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify([result.family, result.n, result.hasExposure]))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type GlmFit, type GlmOptions, type GlmFamily } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const family = "poisson" satisfies GlmFamily
const options: GlmOptions<Row, "size", typeof family> = {
  family, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = Stats.glm(data, options).pipe(
  Effect.provide(Frame.local),
)
const result: GlmFit<Row, "size", typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify([result.family, result.n, result.hasExposure]))
```

### Expected output of either program

```json
["poisson",4,false]
```

## Behavior

`"binomial"` uses the logit link for a boolean or 0/1 response. `"poisson"` uses the log link for nonnegative safe integer counts. Only Poisson accepts a positive `exposure`, whose logarithm enters as an offset.

Supply at least one named predictor and a response. The intercept defaults to true and confidence to 0.95. Fit more complete rows than coefficients, including the intercept. Redundant predictors give `SingularDesign`. A smaller sample gives `InsufficientData`.

Iteratively reweighted least squares defaults to `maxIterations: 100` and `tolerance: 1e-10`. Use a positive safe integer and a tolerance strictly between 0 and 1. For `NoConvergence` inspect separation and predictor scales before increasing the iteration budget.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object, const K extends string, F extends GlmFamily>(options: GlmInput<A, K, F>): <E, R>(input: Frame<A, E, R>) => Analysis<GlmFit<A, K, F>, E, R>
```

Overload 2

```ts
<A extends object, E, R, const K extends string, F extends GlmFamily>(input: Frame<A, E, R>, options: GlmInput<NoInfer<A>, K, F>): Analysis<GlmFit<A, K, F>, E, R>
```

Overload 3

```ts
<A extends object, const K extends string, F extends GlmFamily>(options: GlmArgument<A, K, F>): <E, R>(input: Frame<A, E, R>) => Analysis<GlmFit<A, K, F>, E, R>
```

Overload 4

```ts
<F extends GlmFamily, V extends Focus<number | null | (NoInfer<F> extends "binomial" ? boolean : never)>, const P extends Measures, X extends Focus<number | null> = never>(options: GlmFields<F, V, P, X>): <A extends FieldRow<V | P[keyof P] | X>, E, R>(input: Frame<A, E, R>) => Analysis<GlmFit<A, keyof P & string, F>, E, R>
```

Overload 5

```ts
<A extends object, E, R, const K extends string, F extends GlmFamily>(input: Frame<A, E, R>, options: GlmArgument<NoInfer<A>, K, F>): Analysis<GlmFit<A, K, F>, E, R>
```

### Supporting types

```ts
type GlmInput<A extends object, K extends string, F extends GlmFamily = GlmFamily> = WithFields<ModelOptions<A, K>> & GlmSettings<F> & WithFields<Outcome<A>[F]>;
```

```ts
type GlmSettings<F extends GlmFamily> = {
    readonly family: F;
    readonly maxIterations?: number;
    readonly tolerance?: number;
};
```

```ts
type Outcome<A extends object> = {
    readonly binomial: {
        readonly family: "binomial";
        readonly response: Selector<A, number | boolean>;
        readonly exposure?: never;
    };
    readonly poisson: {
        readonly family: "poisson";
        readonly response: Selector<A, number>;
        readonly exposure?: Selector<A, number>;
    };
};
```

```ts
type GlmArgument<A extends object, K extends string, F extends GlmFamily> = GlmOptions<A, K, F> | WithFields<GlmOptions<A, K, F>>;
```

```ts
type Measures = Readonly<Record<string, Focus<number | null>>>;
```

```ts
type GlmFields<F extends GlmFamily, V, P, X> = Omit<ModelOptions<object, string>, "predictors"> & GlmSettings<F> & {
    readonly response: V;
    readonly predictors: P;
    readonly exposure?: [
        F
    ] extends [
        "poisson"
    ] ? X : never;
};
```

## See also

- [Counts and probabilities](/foldy/docs/generalized-models.md)

[`GlmOptions`](/foldy/docs/reference/stats/GlmOptions.md) · [`GlmFamily`](/foldy/docs/reference/stats/GlmFamily.md) · [`GlmFit`](/foldy/docs/reference/stats/GlmFit.md) · [`Stats.Glm`](/foldy/docs/reference/stats/Stats.Glm-model.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md) · [`ModelOptions`](/foldy/docs/reference/stats/adapter/ModelOptions.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L242)
