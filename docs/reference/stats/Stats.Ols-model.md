# Stats.Ols

`@foldy/stats` · function

Declare a versioned linear regression class. Put the numeric outcome in `trainOnly` so future rows can omit it. Predictors see only `requires`. The covariance defaults to classical, with HC3 available.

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
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

const read = Effect.gen(function* () {
  const model = yield* Cost.fit(data)
  const Json = Schema.fromJsonString(Cost.Fitted)
  const saved = yield* Schema.encodeEffect(Json)(model)
  const restored = yield* Schema.decodeUnknownEffect(Json)(saved)
  const next = Frame.fromRows([{ x: 5 }])
  const rows = yield* Frame.collect(restored.predict(next))
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Expected output

```json
[10.5]
```

## Behavior

Pick a nonblank id and a positive safe integer `version`. Invalid identity throws `StatsError` synchronously. Separate the decoded fields needed later (`requires`) from the additional training fields (`trainOnly`). These schemas guide types and snapshot compatibility. Validate external data at the source.

Use one or more numeric predictors. The intercept defaults to true, confidence to 0.95 and missing to `"drop"`. The complete rows must outnumber the fitted coefficients. A rank-deficient design cannot be fit. See `SampleOptions` for the input limit.

`Model.fit(frame)` returns an Analysis. Each run reads the frame with its executor and fits in memory. `Model.Fitted` is a Schema codec. Accessing it prepares the formula synchronously and can throw for invalid settings. The fit path reports preparation errors through Effect.

The fitted value’s `model.predict(data)` produces a lazy frame with a new column (`as` defaults to `"prediction"`). Calling `Model.predict(data)` on the class returns an Effect that reads `Model.Current` to choose the fit. Neither call fetches rows.

Use `Schema.fromJsonString(Model.Fitted)` for JSON. Decoding validates the snapshot and restores local bindings. Plain JSON of a fitted value loses the formula. Version the declaration when units, meaning or features change. Keep unrelated models on separate service keys.

## TypeScript

```ts
<const I extends string, const V extends number, const C extends ColumnSchemas, const T extends ColumnSchemas, const K extends string, const N extends string = "prediction">(id: I, options: Predictors<V, C, T, K, N> & { readonly response: Column<Row<C> & Row<T>, number>; readonly covariance?: "classical" | "HC3"; }): OlsModel<I, V, Row<C>, Row<T>, K, N>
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

- `import type { Ols } from "@foldy/stats/adapter"` · `typeof Ols`

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

- [Train, save and serve a model](/foldy/docs/examples/stats/sales.md)
- [Plan for 30 visitors](/foldy/docs/examples/stats/forecast.md)
- [Read two slopes together](/foldy/docs/examples/stats/traffic.md)

[`OlsModel`](/foldy/docs/reference/stats/OlsModel.md) · [`NamedOls`](/foldy/docs/reference/stats/NamedOls.md) · [`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md) · [`Stats.fit`](/foldy/docs/reference/stats/Stats.fit.md) · [`ModelDefinition`](/foldy/docs/reference/stats/ModelDefinition.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md) · [`ModelOptions`](/foldy/docs/reference/stats/adapter/ModelOptions.md) · [`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md) · [`Column`](/foldy/docs/reference/stats/Column.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L75)
