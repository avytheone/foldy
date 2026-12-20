# Definition

`@foldy/stats/adapter` · type

Minimal fit protocol. Accept a frame of training rows `A` and preserve its failures and services in `Analysis<M, E, R>`. An adapter implementing this interface can be passed to `Stats.fit`.

```ts
import type { Definition } from "@foldy/stats/adapter"
```

## TypeScript

```ts
interface Definition<A extends object, M> {
    readonly fit: <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>;
}
```

- [`Definition.fit`](/foldy/docs/reference/stats/adapter/Definition/#member-fit) — Each run reads a training frame and returns an independent fit. The caller supplies the source services and `Frame.Executor`. Training can fail with `StatsError`. The result is not installed as `Current` automatically.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { Current } from "@foldy/stats"
import type { Definition } from "@foldy/stats/adapter"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

type Model = typeof Cost.Fitted.Type
const train: Definition<Frame.Row<typeof data>, Model> = Cost
const choose: Effect.Effect<Model, never, Current<Model>> = Cost.Current
const read = Effect.gen(function* () {
  const instance = yield* train.fit(data)
  const active = yield* choose.pipe(Effect.provideService(Cost.Current, instance))
  return active === instance
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Expected output

```json
true
```

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`Stats.fit`](/foldy/docs/reference/stats/Stats.fit.md) · [`ModelDefinition`](/foldy/docs/reference/stats/ModelDefinition.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L13)
