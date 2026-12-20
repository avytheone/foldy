# NamedPca

`@foldy/stats` · type

A fitted PCA with declaration identity, stored training scales and a bound `project` operation for the declared axes.

```ts
import type { NamedPca } from "@foldy/stats"
```

## TypeScript

```ts
type NamedPca<I extends string, V extends number, X extends object, C extends string, K extends string> = PcaFit<X, C, K> & Named<I, V> & {
    readonly project: Apply<X, K>;
};
```

```ts
axes: Readonly<Record<K, PcaAxis<C>>>
spectrum: readonly number[]
```

- [`NamedPca.axes`](/foldy/docs/reference/stats/NamedPca/#member-axes) — Requested components in decreasing order of eigenvalue, keyed by their declared names.
- [`NamedPca.spectrum`](/foldy/docs/reference/stats/NamedPca/#member-spectrum) — All eigenvalues of the correlation matrix, largest first. Divide an axis eigenvalue by their sum to get its share of total variance.
- [`NamedPca.project`](/foldy/docs/reference/stats/NamedPca/#member-project) — Compute component scores with this fit’s training centers, scales and loadings. The result is a lazy frame. Output names must be free on the input rows.

### Supporting types

```ts
type Named<I extends string, V extends number> = {
    readonly [owner]: Identity<I, V>;
};
```

```ts
type Apply<X extends object, N extends string> = <B extends X, E, R>(frame: Input<B, E, R, N>) => Output<B, E, R, N>;
```

```ts
type Input<B extends object, E, R, N extends string> = Frame<B, E, R> & Fresh<B, N>;
```

```ts
type Output<B extends object, E, R, N extends string> = Frame<Scored<B, N>, E, R>;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type PcaModel, type NamedPca } from "@foldy/stats"

type X = { readonly x: number, readonly y: number }
type Order = { readonly id: number }
const size: PcaModel<"lab/Size", 1, X, Order, "x" | "y", "pc1"> =
  Stats.Pca("lab/Size", {
    version: 1, requires: { x: Schema.Number, y: Schema.Number },
    trainOnly: { id: Schema.Number }, rowOrder: ["id"], axes: ["pc1"],
    columns: $ => ({ x: $.x, y: $.y }),
  })
const rows = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
const read = size.fit(rows).pipe(Effect.provide(Frame.local))
const model: NamedPca<"lab/Size", 1, X, "x" | "y", "pc1"> =
  await Effect.runPromise(read)
const next = Frame.fromRows([{ x: 2, y: 5 }])
const current = await Effect.runPromise(size.project(next).pipe(
  Effect.provideService(size.Current, model),
))
const [a, b] = await Effect.runPromise(Effect.all([
  Frame.collect(model.project(next)), Frame.collect(current),
]).pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([model.axes.pc1.eigenvalue.toFixed(2), a[0]!.pc1, b[0]!.pc1]))
```

Expected output

```json
["2.00",0,0]
```

## Behavior

Call `model.project(data)` on a fitted value for a lazy frame with all declared axes, or provide `Model.Current` and yield `Model.project(data)` on the class. New rows need only the scoring features. Use `Stats.project` to select fewer axes or rebind features.

Scoring preserves input rows and their errors and services. Empty input yields no rows. At execution every used feature and output must be finite. Missing values can give `Frame.DataViolation`. Choose fresh output names to avoid `Frame.InvalidPlan` or a runtime collision. Check the actual source and expressions with `Frame.check` before using Polars.

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`Stats.Pca`](/foldy/docs/reference/stats/Stats.Pca-model.md) · [`PcaFit`](/foldy/docs/reference/stats/PcaFit.md) · [`Stats.project`](/foldy/docs/reference/stats/Stats.project.md) · [`Identity`](/foldy/docs/reference/stats/adapter/Identity.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/docs/reference/stats/adapter/Fresh.md) · [`Scored`](/foldy/docs/reference/stats/Scored.md) · [`PcaAxis`](/foldy/docs/reference/stats/PcaAxis.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L148)
