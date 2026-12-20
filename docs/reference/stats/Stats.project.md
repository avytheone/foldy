# Stats.project

`@foldy/stats` · function

Add scores along a nonempty subset of fitted principal axes. Use distinct fitted axis names that are absent from the input. The output type retains the requested keys.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.project(fit, data, { axes })
data.pipe(Stats.project(fit, { axes }))
```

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
const other = Frame.fromRows([{ width: 2, length: 5 }])
const result = other.pipe(
  Stats.project(fit, {
    axes: ["pc1"], columns: $ => ({ a: $.width, b: $.length }),
  }),
  Frame.collect, Effect.provide(Frame.local),
)
const rows = await Effect.runPromise(result)
console.log(JSON.stringify(rows.map(r => Number(r.pc1.toFixed(2)))))
```

### Direct call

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
const other = Frame.fromRows([{ width: 2, length: 5 }])
const result = Stats.project(fit, other, {
  axes: ["pc1"], columns: $ => ({ a: $.width, b: $.length }),
}).pipe(
  Frame.collect, Effect.provide(Frame.local),
)
const rows = await Effect.runPromise(result)
console.log(JSON.stringify(rows.map(r => Number(r.pc1.toFixed(2)))))
```

### Expected output of either program

```json
[0]
```

## Behavior

Reuse the original expressions or pass `columns` covering exactly the fitted features on a new row type. Each score is a weighted sum using training means and scales. A missing feature name in the mapping gives an invalid plan.

Scoring preserves input rows and their errors and services. Empty input yields no rows. At execution every used feature and output must be finite. Missing values can give `Frame.DataViolation`. Choose fresh output names to avoid `Frame.InvalidPlan` or a runtime collision. Check the actual source and expressions with `Frame.check` before using Polars.

## TypeScript

Overload 1

```ts
<A extends object, C extends string, K extends string, B extends A, E, R, const Axes extends NonEmpty<NoInfer<K>>>(fit: PcaFit<A, C, K>, input: Frame<B, E, R>, options: { readonly axes: Axes; readonly columns?: never; } & NoCollision<B, Axes>): Frame<Projected<B, Axes[number]>, E, R>
```

Overload 2

```ts
<A extends object, C extends string, K extends string, B extends object, E, R, const Axes extends NonEmpty<NoInfer<K>>>(fit: PcaFit<A, C, K>, input: Frame<B, E, R>, options: { readonly axes: Axes; readonly columns: PcaColumns<NoInfer<B>, NoInfer<C>>; } & NoCollision<B, Axes>): Frame<Projected<B, Axes[number]>, E, R>
```

Overload 3

```ts
<A extends object, C extends string, K extends string, const Axes extends NonEmpty<NoInfer<K>>>(fit: PcaFit<A, C, K>, options: { readonly axes: Axes; readonly columns?: never; }): <B extends A, E, R>(input: Frame<B, E, R> & NoCollision<B, Axes>) => Frame<Projected<B, Axes[number]>, E, R>
```

Overload 4

```ts
<A extends object, C extends string, K extends string, B extends object, const Axes extends NonEmpty<NoInfer<K>>>(fit: PcaFit<A, C, K>, options: { readonly axes: Axes; readonly columns: PcaColumns<B, NoInfer<C>>; }): <E, R>(input: Frame<B, E, R> & NoCollision<B, Axes>) => Frame<Projected<B, Axes[number]>, E, R>
```

Overload 5

```ts
<A extends object, C extends string, K extends string, const Axes extends NonEmpty<NoInfer<K>>, const P extends Readonly<Record<NoInfer<C>, Focus<number>>>>(fit: PcaFit<A, C, K>, options: { readonly axes: Axes; readonly columns: P & Record<Exclude<keyof P, C>, never>; }): <B extends FieldRow<P[keyof P]>, E, R>(input: Frame<B, E, R> & NoCollision<B, Axes>) => Frame<Projected<B, Axes[number]>, E, R>
```

### Supporting types

```ts
type NonEmpty<T> = readonly [
    T,
    ...ReadonlyArray<T>
];
```

```ts
type NoCollision<B, Axes extends NonEmpty<string>> = Fresh<B, Axes[number]>;
```

```ts
type PcaColumns<A extends object, C extends string> = Columns<A, C, number>;
```

### Other import paths

- `import type { project } from "@foldy/stats/adapter"` · `typeof project`

## See also

- [Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

[`Stats.pca`](/foldy/docs/reference/stats/Stats.pca.md) · [`PcaFit`](/foldy/docs/reference/stats/PcaFit.md) · [`Scored`](/foldy/docs/reference/stats/Scored.md) · [`Stats.Pca`](/foldy/docs/reference/stats/Stats.Pca-model.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/docs/reference/stats/adapter/Fresh.md) · [`Columns`](/foldy/docs/reference/stats/Columns.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/pca.ts#L308)
