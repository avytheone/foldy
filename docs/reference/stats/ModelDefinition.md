# ModelDefinition

`@foldy/stats` · type

Static contract of a versioned model. `I` and `V` identify it, `A` describes training rows, `M` the live fitted value and `S` its encoded snapshot. Extend the returned class and use the static members directly.

```ts
import type { ModelDefinition } from "@foldy/stats"
```

## TypeScript

```ts
interface ModelDefinition<I extends string, V extends number, A extends object, M, S> extends Prepared<A, M, S> {
    new (): object;
    readonly id: I;
    readonly version: V;
    readonly Current: Context.Service<Current<M>, M>;
}
```

```ts
Fitted: Schema.Codec<M, S, never, never>
fit: <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>
```

- [`ModelDefinition.id`](/foldy/docs/reference/stats/ModelDefinition/#member-id) — Nonblank model ID, part of the service key and the stored model’s identity.
- [`ModelDefinition.version`](/foldy/docs/reference/stats/ModelDefinition/#member-version) — Positive safe integer chosen by the author. Change it when a new formula or unit makes an earlier fit incompatible.
- [`ModelDefinition.fit`](/foldy/docs/reference/stats/ModelDefinition/#member-fit) — Each run reads a training frame and returns an independent fit. The caller supplies the source services and `Frame.Executor`. Training can fail with `StatsError`. The result is not installed as `Current` automatically.
- [`ModelDefinition.Fitted`](/foldy/docs/reference/stats/ModelDefinition/#member-Fitted) — Schema codec for saving and restoring a fit. The first access prepares the formula synchronously. Invalid settings can throw here. Use the same declaration to restore the saved data.
- [`ModelDefinition.Current`](/foldy/docs/reference/stats/ModelDefinition/#member-Current) — Provide a fit with `Effect.provideService` or a layer. The key depends only on model kind, `id` and `version`. Different formulas or units need distinct ids or versions. A shared key can silently select the wrong fit. [Example](/foldy/docs/reference/stats/Current.md)

### Supporting types

```ts
interface Prepared<A extends object, M, S> extends Definition<A, M> {
    readonly Fitted: Schema.Codec<M, S>;
}
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { ModelDefinition } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

function save<I extends string, V extends number, A extends object, M, S>(
  declaration: ModelDefinition<I, V, A, M, S>, model: M,
) {
  return Schema.encodeEffect(declaration.Fitted)(model)
}

const read = Effect.gen(function* () {
  const model = yield* Cost.fit(data)
  const saved = yield* save(Cost, model)
  return [saved.id, saved.version]
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Expected output

```json
["lab/Cost",1]
```

## Behavior

`Model.fit(frame)` returns an Analysis. Each run reads the frame with its executor and fits in memory. `Model.Fitted` is a Schema codec. Accessing it prepares the formula synchronously and can throw for invalid settings. The fit path reports preparation errors through Effect.

Use `Schema.fromJsonString(Model.Fitted)` for JSON. Decoding validates the snapshot and restores local bindings. Plain JSON of a fitted value loses the formula. Version the declaration when units, meaning or features change. Keep unrelated models on separate service keys.

## See also

- [Fit, save and load a model](/foldy/docs/fit-and-save.md)

[`Stats.fit`](/foldy/docs/reference/stats/Stats.fit.md) · [`Current`](/foldy/docs/reference/stats/Current.md) · [`Definition`](/foldy/docs/reference/stats/adapter/Definition.md) · [`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L23)
