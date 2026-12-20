# Stats.Pca

`@foldy/stats` · function

Declare a reusable principal component analysis. Put identifiers used only for training order in `trainOnly` and the numeric measures in `requires`.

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
class Size extends Stats.Pca("lab/Size", {
  version: 1, requires: { x: Schema.Number, y: Schema.Number },
  trainOnly: { id: Schema.Number }, columns: $ => ({ x: $.x, y: $.y }),
  rowOrder: ["id"], axes: ["size"],
}) {}

const read = Effect.gen(function* () {
  const ordered = Frame.fromRows([
    { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 4 },
    { id: 3, x: 3, y: 6 }, { id: 4, x: 4, y: 9 },
  ])
  const model = yield* Size.fit(ordered)
  const rows = yield* Frame.collect(model.project(data))
  return rows.map(row => Number(row.size.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Expected output

```json
[-1.49,-0.67,0.41,1.76]
```

## Behavior

Pick a nonblank id and a positive safe integer `version`. Invalid identity throws `StatsError` synchronously. Separate the decoded fields needed later (`requires`) from the additional training fields (`trainOnly`). These schemas guide types and snapshot compatibility. Validate external data at the source.

`rowOrder` is a nonempty tuple of order keys that together uniquely identify every training row. Duplicates, missing keys and nonfinite or missing feature values give `InvalidObservation`. No rows are silently dropped. Need at least two rows and more than `scale.ddof`. Constant features give `ConstantSample`.

Supply unique, nonempty `axes` names in order of decreasing eigenvalue. Request at most as many axes as features. Z-score scaling defaults to `ddof: 1`. Orient each axis by making the first loading above the absolute tolerance (default 1e-8) positive. Tolerance must be in [0, 1).

`Model.fit(frame)` returns an Analysis. Each run reads the frame with its executor and fits in memory. `Model.Fitted` is a Schema codec. Accessing it prepares the formula synchronously and can throw for invalid settings. The fit path reports preparation errors through Effect.

Call `model.project(data)` on a fitted value for a lazy frame with all declared axes, or provide `Model.Current` and yield `Model.project(data)` on the class. New rows need only the scoring features. Use `Stats.project` to select fewer axes or rebind features.

Use `Schema.fromJsonString(Model.Fitted)` for JSON. Decoding validates the snapshot and restores local bindings. Plain JSON of a fitted value loses the formula. Version the declaration when units, meaning or features change. Keep unrelated models on separate service keys.

## TypeScript

```ts
<const I extends string, const V extends number, const C extends ColumnSchemas, const T extends ColumnSchemas, const P extends string, const K extends string>(id: I, options: Inputs<V, C, T> & Omit<PcaInput<Row<C> & Row<T>, P, K>, "columns"> & { readonly columns: PcaInput<Row<C>, P, K>["columns"]; }): PcaModel<I, V, Row<C>, Row<T>, P, K>
```

### Supporting types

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

- `import type { Pca } from "@foldy/stats/adapter"` · `typeof Pca`

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

- [Compare listening and buying](/foldy/docs/examples/stats/release-profile.md)

[`PcaModel`](/foldy/docs/reference/stats/PcaModel.md) · [`NamedPca`](/foldy/docs/reference/stats/NamedPca.md) · [`Stats.pca`](/foldy/docs/reference/stats/Stats.pca.md) · [`Stats.project`](/foldy/docs/reference/stats/Stats.project.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`PcaInput`](/foldy/docs/reference/stats/adapter/PcaInput.md) · [`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L158)
