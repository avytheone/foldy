# Stats.pca

`@foldy/stats` · function

Standardize named features and fit principal axes of their correlation matrix. `columns` defines the feature names. `axes` determines the output keys.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.pca(data, options)
data.pipe(Stats.pca(options))
```

Result `Analysis<PcaFit<A, C, K>, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.pca({
    columns: $ => ({ a: $.x, b: $.y }), rowOrder: ["id"], axes: ["pc1"],
  }),
  Effect.provide(Frame.local),
))
console.log(JSON.stringify(Number(fit.axes.pc1.eigenvalue.toFixed(2))))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
const fit = await Effect.runPromise(Stats.pca(data, {
  columns: $ => ({ a: $.x, b: $.y }), rowOrder: ["id"], axes: ["pc1"],
}).pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify(Number(fit.axes.pc1.eigenvalue.toFixed(2))))
```

### Expected output of either program

```json
2
```

## Behavior

`rowOrder` is a nonempty tuple of order keys that together uniquely identify every training row. Duplicates, missing keys and nonfinite or missing feature values give `InvalidObservation`. No rows are silently dropped. Need at least two rows and more than `scale.ddof`. Constant features give `ConstantSample`.

Supply unique, nonempty `axes` names in order of decreasing eigenvalue. Request at most as many axes as features. Z-score scaling defaults to `ddof: 1`. Orient each axis by making the first loading above the absolute tolerance (default 1e-8) positive. Tolerance must be in [0, 1).

The executor reads the projection, then fitting and sorting run in memory. `maxRows` bounds the input and defaults to no cap. Unstable decompositions can fail with `NumericRange` or `NoConvergence`.

## TypeScript

Overload 1

```ts
<A extends object, const C extends string, const K extends string>(options: PcaInput<A, C, K>): <E, R>(input: Frame<A, E, R>) => Analysis<PcaFit<A, C, K>, E, R>
```

Overload 2

```ts
<const C extends Readonly<Record<string, Focus<number>>>, const O extends string | Focus<Ordered>, const K extends string>(options: Omit<PcaOptions<object, string, K>, "columns" | "rowOrder"> & { readonly columns: C; readonly rowOrder: NonEmpty<O>; }): <A extends FieldRow<C[keyof C] | O> & Record<Extract<O, string>, Ordered>, E, R>(input: Frame<A, E, R>) => Analysis<PcaFit<A, keyof C & string, K>, E, R>
```

Overload 3

```ts
<A extends object, E, R, const C extends string, const K extends string>(input: Frame<A, E, R>, options: PcaInput<NoInfer<A>, C, K>): Analysis<PcaFit<A, C, K>, E, R>
```

### Supporting types

```ts
type Ordered = string | number | bigint | boolean;
```

```ts
type NonEmpty<T> = readonly [
    T,
    ...ReadonlyArray<T>
];
```

## See also

- [Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

[`PcaOptions`](/foldy/docs/reference/stats/PcaOptions.md) · [`PcaFit`](/foldy/docs/reference/stats/PcaFit.md) · [`Stats.Pca`](/foldy/docs/reference/stats/Stats.Pca-model.md) · [`Stats.project`](/foldy/docs/reference/stats/Stats.project.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`PcaInput`](/foldy/docs/reference/stats/adapter/PcaInput.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/pca.ts#L66)
