# Stats.Glm

`@foldy/stats` · function

Declare logistic regression (`"binomial"` for booleans or 0/1) or Poisson regression (`"poisson"` for counts). A positive Poisson exposure belongs in `requires` because scoring needs it too.

```ts
import { Stats } from "@foldy/stats"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Visits extends Stats.Glm("lab/Visits", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  family: "poisson", predictors: $ => ({ size: $.x }), response: $ => $.y,
  as: "visits",
}) {}

const read = Effect.gen(function* () {
  const model = yield* Visits.fit(data)
  const next = Frame.fromRows([{ x: 2 }, { x: 3 }])
  const rows = yield* Frame.collect(next.pipe(model.predict))
  return rows.map(row => Number(row.visits.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Expected output

```json
[4.17,6.09]
```

## Behavior

Pick a nonblank id and a positive safe integer `version`. Invalid identity throws `StatsError` synchronously. Separate the decoded fields needed later (`requires`) from the additional training fields (`trainOnly`). These schemas guide types and snapshot compatibility. Validate external data at the source.

Use one or more numeric predictors. The intercept defaults to true, confidence to 0.95 and missing to `"drop"`. The complete rows must outnumber the fitted coefficients. A rank-deficient design cannot be fit. See `SampleOptions` for the input limit.

The solver uses at most 100 iterations and tolerance 1e-10 by default. See `Stats.glm` for convergence and input constraints.

`Model.fit(frame)` returns an Analysis. Each run reads the frame with its executor and fits in memory. `Model.Fitted` is a Schema codec. Accessing it prepares the formula synchronously and can throw for invalid settings. The fit path reports preparation errors through Effect.

The fitted value’s `model.predict(data)` produces a lazy frame with a new column (`as` defaults to `"prediction"`). Calling `Model.predict(data)` on the class returns an Effect that reads `Model.Current` to choose the fit. Neither call fetches rows.

Use `Schema.fromJsonString(Model.Fitted)` for JSON. Decoding validates the snapshot and restores local bindings. Plain JSON of a fitted value loses the formula. Version the declaration when units, meaning or features change. Keep unrelated models on separate service keys.

## TypeScript

```ts
<const I extends string, const V extends number, const C extends ColumnSchemas, const T extends ColumnSchemas, const K extends string, const F extends GlmFamily, const N extends string = "prediction">(id: I, options: Predictors<V, C, T, K, N> & { readonly family: F; readonly maxIterations?: number; readonly tolerance?: number; } & ({ readonly family: "binomial"; readonly response: Column<Row<C> & Row<T>, number | boolean>; readonly exposure?: never; } | { readonly family: "poisson"; readonly response: Column<Row<C> & Row<T>, number>; readonly exposure?: Column<Row<C>, number>; })): GlmModel<I, V, Row<C>, Row<T>, K, N, F>
```

### Supporting types

```ts
type Predictors<V extends number, C extends ColumnSchemas, T extends ColumnSchemas, K extends string, N extends string> = Inputs<V, C, T> & WithFields<ModelOptions<Row<C>, K>> & {
    readonly as?: N;
};
```

```ts
type Inputs<V extends number, C extends ColumnSchemas, T extends ColumnSchemas> = {
    readonly version: V;
    readonly requires: C;
    readonly trainOnly: T & {
        readonly [P in keyof C]?: never;
    };
};
```

### Other import paths

- `import type { Glm } from "@foldy/stats/adapter"` · `typeof Glm`

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

- [Invite a visitor to listen](/foldy/docs/examples/stats/invitations.md)
- [Revisit the order quantity](/foldy/docs/examples/stats/count-forecast.md)
- [Compare equal hours](/foldy/docs/examples/stats/booth-hours.md)

[`GlmModel`](/foldy/docs/reference/stats/GlmModel.md) · [`NamedGlm`](/foldy/docs/reference/stats/NamedGlm.md) · [`Stats.glm`](/foldy/docs/reference/stats/Stats.glm.md) · [`GlmFamily`](/foldy/docs/reference/stats/GlmFamily.md) · [`Stats.fit`](/foldy/docs/reference/stats/Stats.fit.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md) · [`ModelOptions`](/foldy/docs/reference/stats/adapter/ModelOptions.md) · [`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md) · [`Column`](/foldy/docs/reference/stats/Column.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L112)
