# GlmModel

`@foldy/stats` · type

Static side of a declared GLM. The family `F` determines the response domain. Training needs `X & T`, prediction needs `X` and a free output name `N`.

```ts
import type { GlmModel } from "@foldy/stats"
```

## TypeScript

```ts
interface GlmModel<I extends string, V extends number, X extends object, T extends object, K extends string, N extends string, F extends GlmFamily> extends Regression<I, V, X, T, NamedGlm<I, V, X, K, N, F>, N, GlmSnapshot<I, V, F>> {
}
```

```ts
id: I
version: V
Current: Context.Service<Current<NamedGlm<I, V, X, K, N, F>>, NamedGlm<I, V, X, K, N, F>>
Fitted: Schema.Codec<NamedGlm<I, V, X, K, N, F>, {
    readonly family: F;
    readonly report: {
        readonly iterations: number;
        readonly logLikelihood: number;
        readonly deviance: number;
        readonly nullDeviance: number;
        readonly pearsonChiSquare: number;
        readonly n: number;
        readonly dropped: number;
    };
    readonly parameters: {
        readonly features: readonly {
            readonly name: string;
            readonly unit: number;
            readonly origin: number;
            readonly offset: number;
            readonly scale: number;
        }[];
        readonly beta: readonly number[];
        readonly covariance: readonly (readonly number[])[];
    };
    readonly id: I;
    readonly version: V;
    readonly bindings: string;
    readonly intercept: boolean;
    readonly confidence: number;
    readonly format: "foldy/glm/1";
}, never, never>
fit: <E, R>(frame: Frame<X & T, E, R>) => Analysis<NamedGlm<I, V, X, K, N, F>, E, R>
predict: ApplyCurrent<NamedGlm<I, V, X, K, N, F>, X, N>
```

- [`GlmModel.id`](/foldy/docs/reference/stats/GlmModel/#member-id) — Nonblank model ID, part of the service key and the stored model’s identity.
- [`GlmModel.version`](/foldy/docs/reference/stats/GlmModel/#member-version) — Positive safe integer chosen by the author. Change it when a new formula or unit makes an earlier fit incompatible.
- [`GlmModel.fit`](/foldy/docs/reference/stats/GlmModel/#member-fit) — Each run reads a training frame and returns an independent fit. The caller supplies the source services and `Frame.Executor`. Training can fail with `StatsError`. The result is not installed as `Current` automatically.
- [`GlmModel.Fitted`](/foldy/docs/reference/stats/GlmModel/#member-Fitted) — Schema codec for saving and restoring a fit. The first access prepares the formula synchronously. Invalid settings can throw here. Use the same declaration to restore the saved data.
- [`GlmModel.Current`](/foldy/docs/reference/stats/GlmModel/#member-Current) — Provide a fit with `Effect.provideService` or a layer. The key depends only on model kind, `id` and `version`. Different formulas or units need distinct ids or versions. A shared key can silently select the wrong fit.
- [`GlmModel.predict`](/foldy/docs/reference/stats/GlmModel/#member-predict) — Read `Current` and return a lazy scoring frame inside an Effect. Only the fields in `requires` are needed. Use `Frame.collect` to evaluate the new column.

### Supporting types

```ts
type Regression<I extends string, V extends number, X extends object, T extends object, M, N extends string, S> = ModelDefinition<I, V, X & T, M, S> & {
    readonly predict: ApplyCurrent<M, X, N>;
};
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

```ts
type GlmSnapshot<I extends string, V extends number, F extends GlmFamily> = {
    readonly family: F;
    readonly report: {
        readonly iterations: number;
        readonly logLikelihood: number;
        readonly deviance: number;
        readonly nullDeviance: number;
        readonly pearsonChiSquare: number;
        readonly n: number;
        readonly dropped: number;
    };
    readonly parameters: {
        readonly features: readonly {
            readonly name: string;
            readonly unit: number;
            readonly origin: number;
            readonly offset: number;
            readonly scale: number;
        }[];
        readonly beta: readonly number[];
        readonly covariance: readonly (readonly number[])[];
    };
    readonly id: I;
    readonly version: V;
    readonly bindings: string;
    readonly intercept: boolean;
    readonly confidence: number;
    readonly format: "foldy/glm/1";
}
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { GlmModel, NamedGlm } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type X = { readonly x: number }
type Y = { readonly y: number }
const visits: GlmModel<"lab/Visits", 1, X, Y, "size", "n", "poisson"> =
  Stats.Glm("lab/Visits", {
    version: 1, family: "poisson", as: "n",
    requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
    predictors: $ => ({ size: $.x }), response: $ => $.y,
  })
const read = visits.fit(data).pipe(Effect.provide(Frame.local))
const model: NamedGlm<"lab/Visits", 1, X, "size", "n", "poisson"> =
  await Effect.runPromise(read)
const next = Frame.fromRows([{ x: 2 }])
const explicit = model.predict(next)
const current = await Effect.runPromise(visits.predict(next).pipe(
  Effect.provideService(visits.Current, model),
))
const score = Frame.collect(explicit).pipe(Effect.provide(Frame.local))
const other = Frame.collect(current).pipe(Effect.provide(Frame.local))
const [a, b] = await Effect.runPromise(Effect.all([score, other]))
console.log(JSON.stringify([model.family, model.n, a[0]!.n === b[0]!.n]))
```

Expected output

```json
["poisson",4,true]
```

## Behavior

`Model.fit(frame)` returns an Analysis. Each run reads the frame with its executor and fits in memory. `Model.Fitted` is a Schema codec. Accessing it prepares the formula synchronously and can throw for invalid settings. The fit path reports preparation errors through Effect.

The fitted value’s `model.predict(data)` produces a lazy frame with a new column (`as` defaults to `"prediction"`). Calling `Model.predict(data)` on the class returns an Effect that reads `Model.Current` to choose the fit. Neither call fetches rows.

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`Stats.Glm`](/foldy/docs/reference/stats/Stats.Glm-model.md) · [`NamedGlm`](/foldy/docs/reference/stats/NamedGlm.md) · [`ModelDefinition`](/foldy/docs/reference/stats/ModelDefinition.md) · [`GlmFamily`](/foldy/docs/reference/stats/GlmFamily.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/docs/reference/stats/adapter/Fresh.md) · [`Scored`](/foldy/docs/reference/stats/Scored.md) · [`Current`](/foldy/docs/reference/stats/Current.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L108)
