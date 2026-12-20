# OlsModel

`@foldy/stats` · type

Static side of a declared OLS class. `X` contains the required scoring fields and `T` the additional training fields. `K` names predictors and `N` the output column.

```ts
import type { OlsModel } from "@foldy/stats"
```

## TypeScript

```ts
interface OlsModel<I extends string, V extends number, X extends object, T extends object, K extends string, N extends string> extends Regression<I, V, X, T, NamedOls<I, V, X, K, N>, N, OlsSnapshot<I, V>> {
}
```

```ts
id: I
version: V
Current: Context.Service<Current<NamedOls<I, V, X, K, N>>, NamedOls<I, V, X, K, N>>
Fitted: Schema.Codec<NamedOls<I, V, X, K, N>, {
    readonly covariance: "classical" | "HC3";
    readonly report: {
        readonly n: number;
        readonly dropped: number;
    };
    readonly parameters: {
        readonly unit: number;
        readonly residual: number;
        readonly total: number;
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
    readonly format: "foldy/ols/1";
}, never, never>
fit: <E, R>(frame: Frame<X & T, E, R>) => Analysis<NamedOls<I, V, X, K, N>, E, R>
predict: ApplyCurrent<NamedOls<I, V, X, K, N>, X, N>
```

- [`OlsModel.id`](/foldy/docs/reference/stats/OlsModel/#member-id) — Nonblank model ID, part of the service key and the stored model’s identity.
- [`OlsModel.version`](/foldy/docs/reference/stats/OlsModel/#member-version) — Positive safe integer chosen by the author. Change it when a new formula or unit makes an earlier fit incompatible.
- [`OlsModel.fit`](/foldy/docs/reference/stats/OlsModel/#member-fit) — Each run reads a training frame and returns an independent fit. The caller supplies the source services and `Frame.Executor`. Training can fail with `StatsError`. The result is not installed as `Current` automatically.
- [`OlsModel.Fitted`](/foldy/docs/reference/stats/OlsModel/#member-Fitted) — Schema codec for saving and restoring a fit. The first access prepares the formula synchronously. Invalid settings can throw here. Use the same declaration to restore the saved data.
- [`OlsModel.Current`](/foldy/docs/reference/stats/OlsModel/#member-Current) — Provide a fit with `Effect.provideService` or a layer. The key depends only on model kind, `id` and `version`. Different formulas or units need distinct ids or versions. A shared key can silently select the wrong fit.
- [`OlsModel.predict`](/foldy/docs/reference/stats/OlsModel/#member-predict) — Read `Current` and return a lazy scoring frame inside an Effect. Only the fields in `requires` are needed. Use `Frame.collect` to evaluate the new column. [Example](/foldy/docs/reference/stats/Stats.fit.md)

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
type OlsSnapshot<I extends string, V extends number> = {
    readonly covariance: "classical" | "HC3";
    readonly report: {
        readonly n: number;
        readonly dropped: number;
    };
    readonly parameters: {
        readonly unit: number;
        readonly residual: number;
        readonly total: number;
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
    readonly format: "foldy/ols/1";
}
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { OlsModel, NamedOls } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

type X = { readonly x: number }
type Y = { readonly y: number }
const spec: OlsModel<"lab/Cost", 1, X, Y, "size", "prediction"> = Cost
const read = spec.fit(data).pipe(Effect.provide(Frame.local))
const model: NamedOls<"lab/Cost", 1, X, "size", "prediction"> =
  await Effect.runPromise(read)
console.log(JSON.stringify(model.coefficients.size.estimate.toFixed(2)))
```

Expected output

```json
"2.00"
```

## Behavior

`Model.fit(frame)` returns an Analysis. Each run reads the frame with its executor and fits in memory. `Model.Fitted` is a Schema codec. Accessing it prepares the formula synchronously and can throw for invalid settings. The fit path reports preparation errors through Effect.

The fitted value’s `model.predict(data)` produces a lazy frame with a new column (`as` defaults to `"prediction"`). Calling `Model.predict(data)` on the class returns an Effect that reads `Model.Current` to choose the fit. Neither call fetches rows.

## See also

- [Fit, save and load a model](/foldy/docs/fit-and-save.md)

[`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`NamedOls`](/foldy/docs/reference/stats/NamedOls.md) · [`ModelDefinition`](/foldy/docs/reference/stats/ModelDefinition.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/docs/reference/stats/adapter/Fresh.md) · [`Scored`](/foldy/docs/reference/stats/Scored.md) · [`Current`](/foldy/docs/reference/stats/Current.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L71)
