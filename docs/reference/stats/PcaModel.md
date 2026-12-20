# PcaModel

`@foldy/stats` · type

Static side of a declared PCA. `P` names the features and `K` the axes. `project` reads the fitted model from Effect and leaves frame execution for later.

```ts
import type { PcaModel } from "@foldy/stats"
```

## TypeScript

```ts
interface PcaModel<I extends string, V extends number, X extends object, T extends object, P extends string, K extends string> extends ModelDefinition<I, V, X & T, NamedPca<I, V, X, P, K>, PcaSnapshot<I, V>> {
    readonly project: ApplyCurrent<NamedPca<I, V, X, P, K>, X, K>;
}
```

```ts
id: I
version: V
Current: Context.Service<Current<NamedPca<I, V, X, P, K>>, NamedPca<I, V, X, P, K>>
Fitted: Schema.Codec<NamedPca<I, V, X, P, K>, {
    readonly format: "foldy/pca/1";
    readonly id: I;
    readonly version: V;
    readonly bindings: string;
    readonly ddof: number;
    readonly tolerance: number;
    readonly features: readonly {
        readonly name: string;
        readonly unit: number;
        readonly origin: number;
        readonly offset: number;
        readonly deviation: number;
    }[];
    readonly spectrum: readonly number[];
    readonly axes: readonly {
        readonly name: string;
        readonly loadings: readonly number[];
    }[];
}, never, never>
fit: <E, R>(frame: Frame<X & T, E, R>) => Analysis<NamedPca<I, V, X, P, K>, E, R>
```

- [`PcaModel.id`](/foldy/docs/reference/stats/PcaModel/#member-id) — Nonblank model ID, part of the service key and the stored model’s identity.
- [`PcaModel.version`](/foldy/docs/reference/stats/PcaModel/#member-version) — Positive safe integer chosen by the author. Change it when a new formula or unit makes an earlier fit incompatible.
- [`PcaModel.fit`](/foldy/docs/reference/stats/PcaModel/#member-fit) — Each run reads a training frame and returns an independent fit. The caller supplies the source services and `Frame.Executor`. Training can fail with `StatsError`. The result is not installed as `Current` automatically.
- [`PcaModel.Fitted`](/foldy/docs/reference/stats/PcaModel/#member-Fitted) — Schema codec for saving and restoring a fit. The first access prepares the formula synchronously. Invalid settings can throw here. Use the same declaration to restore the saved data.
- [`PcaModel.Current`](/foldy/docs/reference/stats/PcaModel/#member-Current) — Provide a fit with `Effect.provideService` or a layer. The key depends only on model kind, `id` and `version`. Different formulas or units need distinct ids or versions. A shared key can silently select the wrong fit.
- [`PcaModel.project`](/foldy/docs/reference/stats/PcaModel/#member-project) — Use the fit in `Current` to add the named component scores to a lazy frame. Training-only ordering fields are unnecessary when projecting.

### Supporting types

```ts
type PcaSnapshot<I extends string, V extends number> = {
    readonly format: "foldy/pca/1";
    readonly id: I;
    readonly version: V;
    readonly bindings: string;
    readonly ddof: number;
    readonly tolerance: number;
    readonly features: readonly {
        readonly name: string;
        readonly unit: number;
        readonly origin: number;
        readonly offset: number;
        readonly deviation: number;
    }[];
    readonly spectrum: readonly number[];
    readonly axes: readonly {
        readonly name: string;
        readonly loadings: readonly number[];
    }[];
}
```

```ts
type ApplyCurrent<M, X extends object, N extends string> = <B extends X, E, R>(frame: Input<B, E, R, N>) => Effect.Effect<Output<B, E, R, N>, never, Current<M>>;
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

`Model.fit(frame)` returns an Analysis. Each run reads the frame with its executor and fits in memory. `Model.Fitted` is a Schema codec. Accessing it prepares the formula synchronously and can throw for invalid settings. The fit path reports preparation errors through Effect.

Call `model.project(data)` on a fitted value for a lazy frame with all declared axes, or provide `Model.Current` and yield `Model.project(data)` on the class. New rows need only the scoring features. Use `Stats.project` to select fewer axes or rebind features.

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`Stats.Pca`](/foldy/docs/reference/stats/Stats.Pca-model.md) · [`NamedPca`](/foldy/docs/reference/stats/NamedPca.md) · [`ModelDefinition`](/foldy/docs/reference/stats/ModelDefinition.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/docs/reference/stats/adapter/Fresh.md) · [`Scored`](/foldy/docs/reference/stats/Scored.md) · [`Current`](/foldy/docs/reference/stats/Current.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L151)
