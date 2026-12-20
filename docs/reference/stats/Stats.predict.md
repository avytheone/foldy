# Stats.predict

`@foldy/stats` · function

Add a predicted response to each row as a lazy frame transformation. `fit` comes first in both forms. The literal `as` becomes the new column name.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.predict(fit, data, { as })
data.pipe(Stats.predict(fit, { as }))
```

Result `Frame<Scored<B, N>, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Scored } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }),
  Effect.provide(Frame.local),
))
const next = Frame.fromRows([{ width: 5 }])
type Row = Frame.Row<typeof next>
const scored: Frame<Scored<Row, "expected">> = next.pipe(Stats.predict(fit, {
  as: "expected", predictors: $ => ({ size: $.width }),
}))
const rows = await Effect.runPromise(Frame.collect(scored).pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify(rows.map(r => [r.width, Number(r.expected.toFixed(2))])))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Scored } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }),
  Effect.provide(Frame.local),
))
const next = Frame.fromRows([{ width: 5 }])
type Row = Frame.Row<typeof next>
const scored: Frame<Scored<Row, "expected">> = Stats.predict(fit, next, {
  as: "expected", predictors: $ => ({ size: $.width }),
})
const rows = await Effect.runPromise(Frame.collect(scored).pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify(rows.map(r => [r.width, Number(r.expected.toFixed(2))])))
```

### Expected output of either program

```json
[[5,10.5]]
```

## Behavior

Reuse the original expressions on a compatible row, or supply `predictors` with exactly the fitted feature names for another shape. For a direct `Stats.ols` fit, reuse expects the training row type. Rebinding lets you omit the response column.

Reusing Poisson predictors reuses exposure. When rebinding you may supply a new positive exposure expression or rely on one unit. Omitting a required feature or changing exposure alone gives an invalid plan.

Scoring preserves input rows and their errors and services. Empty input yields no rows. At execution every used feature and output must be finite. Missing values can give `Frame.DataViolation`. Choose fresh output names to avoid `Frame.InvalidPlan` or a runtime collision. Check the actual source and expressions with `Frame.check` before using Polars.

## TypeScript

Overload 1

```ts
<A extends object, K extends string, B extends A, E, R, const N extends string>(fit: RegressionFit<A, K>, input: Frame<B, E, R>, options: Reuse<N> & Fresh<B, N>): Frame<Scored<B, N>, E, R>
```

Overload 2

```ts
<A extends object, K extends string, B extends object, E, R, const N extends string, F extends Family>(fit: RegressionFit<A, K> & { readonly family: F; }, input: Frame<B, E, R>, options: Rebind<NoInfer<B>, NoInfer<K>, N, NoInfer<F>> & Fresh<B, N>): Frame<Scored<B, N>, E, R>
```

Overload 3

```ts
<A extends object, K extends string, const N extends string>(fit: RegressionFit<A, K>, options: Reuse<N>): <B extends A, E, R>(input: Frame<B, E, R> & Fresh<B, N>) => Frame<Scored<B, N>, E, R>
```

Overload 4

```ts
<A extends object, K extends string, B extends object, const N extends string, F extends Family>(fit: RegressionFit<A, K> & { readonly family: F; }, options: Rebind<B, NoInfer<K>, N, NoInfer<F>>): <E, R>(input: Frame<B, E, R> & Fresh<B, N>) => Frame<Scored<B, N>, E, R>
```

Overload 5

```ts
<A extends object, K extends string, const N extends string, F extends Family, const P extends Readonly<Record<NoInfer<K>, Focus<number | null>>>, X extends Focus<number | null> = never>(fit: RegressionFit<A, K> & { readonly family: F; }, options: { readonly as: N; readonly predictors: P & Record<Exclude<keyof P, K>, never>; readonly exposure?: "poisson" extends NoInfer<F> ? X : never; }): <B extends FieldRow<P[keyof P] | X>, E, R>(input: Frame<B, E, R> & Fresh<B, N>) => Frame<Scored<B, N>, E, R>
```

### Supporting types

```ts
type Reuse<N extends string> = {
    readonly as: N;
    readonly predictors?: never;
    readonly exposure?: never;
};
```

```ts
type Family = "gaussian" | "binomial" | "poisson";
```

```ts
type Rebind<B extends object, K extends string, N extends string, F extends Family = Family> = {
    readonly as: N;
    readonly predictors: Columns<B, K>;
    readonly exposure?: "poisson" extends F ? Column<B, number> : never;
};
```

### Other import paths

- `import type { predict } from "@foldy/stats/adapter"` · `typeof predict`

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`Scored`](/foldy/docs/reference/stats/Scored.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Stats.Glm`](/foldy/docs/reference/stats/Stats.Glm-model.md) · [`Stats.project`](/foldy/docs/reference/stats/Stats.project.md) · [`RegressionFit`](/foldy/docs/reference/stats/RegressionFit.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/docs/reference/stats/adapter/Fresh.md) · [`Columns`](/foldy/docs/reference/stats/Columns.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/prediction.ts#L70)
