# Current

`@foldy/stats` · type

Type of the Effect requirement for an application-selected fit. Provide the concrete class’s `Current` key with `Effect.provideService` or a Layer. Use `yield* Model.Current` to obtain the value. No global selection is changed by training.

```ts
import type { Current } from "@foldy/stats"
```

## TypeScript

```ts
interface Current<M> {
    readonly [current]: M;
}
```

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

## Behavior

The service key contains the model kind, id and version. Two declarations can share this key even when their selectors compute different quantities. Version the unit and target with the declaration. For side-by-side comparisons, call each fitted value directly.

The fitted value’s `model.predict(data)` produces a lazy frame with a new column (`as` defaults to `"prediction"`). Calling `Model.predict(data)` on the class returns an Effect that reads `Model.Current` to choose the fit. Neither call fetches rows.

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`ModelDefinition`](/foldy/docs/reference/stats/ModelDefinition.md) · [`Stats.fit`](/foldy/docs/reference/stats/Stats.fit.md) · [`NamedOls`](/foldy/docs/reference/stats/NamedOls.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L11)
