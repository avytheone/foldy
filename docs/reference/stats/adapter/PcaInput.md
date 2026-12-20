# PcaInput

`@foldy/stats/adapter` · type

PCA options with field support. Columns can use a dictionary of fields, and order keys may use matching field optics. The fitted features and axes keep their own names.

```ts
import type { PcaInput } from "@foldy/stats/adapter"
```

## TypeScript

```ts
type PcaInput<A extends object, C extends string, K extends string> = WithFields<PcaOptions<A, C, K>>;
```

```ts
columns: ((fields: Fields<A>) => Readonly<Record<C, Expr<number>>>) | { readonly [K in keyof Readonly<Record<C, Expr<number>>>]: Reader<(fields: Fields<A>) => Readonly<Record<C, Expr<number>>>[K]>; }
rowOrder: readonly [Extract<{ [K in keyof A]-?: A[K] extends Ordered ? K : never; }[keyof A], string> | (FieldReader<(fields: Fields<A>) => Frame.Expr<unknown>> & {
    readonly name: Extract<{ [K in keyof A]-?: A[K] extends Ordered ? K : never; }[keyof A], string>;
}), ...(Extract<{ [K in keyof A]-?: A[K] extends Ordered ? K : never; }[keyof A], string> | (FieldReader<(fields: Fields<A>) => Frame.Expr<unknown>> & {
    readonly name: Extract<{ [K in keyof A]-?: A[K] extends Ordered ? K : never; }[keyof A], string>;
}))[]]
scale?: { readonly method: "z-score"; readonly ddof: number; }
axes: readonly [K, ...K[]]
orient?: { readonly rule: "first-significant-loading"; readonly tolerance: number; }
onConstant?: "reject"
maxRows?: number
```

- [`PcaInput.columns`](/foldy/docs/reference/stats/adapter/PcaInput/#member-columns) — Select named finite numeric features for all training rows.
- [`PcaInput.rowOrder`](/foldy/docs/reference/stats/adapter/PcaInput/#member-rowOrder) — Use a nonempty list of keys that uniquely orders training rows.
- [`PcaInput.scale`](/foldy/docs/reference/stats/adapter/PcaInput/#member-scale) — Center and scale each feature before decomposition. Default `{"method":"z-score","ddof":1}`.
- [`PcaInput.axes`](/foldy/docs/reference/stats/adapter/PcaInput/#member-axes) — Give each requested component a distinct output name in order of decreasing variance.
- [`PcaInput.orient`](/foldy/docs/reference/stats/adapter/PcaInput/#member-orient) — In feature order, make the first loading with absolute value strictly above `tolerance` positive. Use a threshold in [0, 1). No qualifying loading gives `InvalidArgument`. Default `{"rule":"first-significant-loading","tolerance":1e-8}`.
- [`PcaInput.onConstant`](/foldy/docs/reference/stats/adapter/PcaInput/#member-onConstant) — A constant feature cannot be standardized. The only supported policy rejects it. Default `"reject"`.
- [`PcaInput.maxRows`](/foldy/docs/reference/stats/adapter/PcaInput/#member-maxRows) — Nonnegative safe integer. Without a cap, collection can consume all available memory. One extra row gives `Frame.OutputLimitExceeded` and no partial result.

### Supporting types

```ts
type Ordered = string | number | bigint | boolean;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type PcaOptions, type PcaFit, type PcaAxis } from "@foldy/stats"
import type { PcaInput } from "@foldy/stats/adapter"

const rows = Frame.fromRows([
  { id: 1, x: 1, y: 3 }, { id: 2, x: 2, y: 5 }, { id: 3, x: 3, y: 7 },
])
type Row = Frame.Row<typeof rows>
type Feature = "a" | "b"
const byName: PcaOptions<Row, Feature, "pc1"> = {
  columns: $ => ({ a: $.x, b: $.y }), rowOrder: ["id"], axes: ["pc1"],
}
const train = (options: PcaInput<Row, Feature, "pc1">) =>
  Stats.pca(rows, options).pipe(Effect.provide(Frame.local))
const fit: PcaFit<Row, Feature, "pc1"> = await Effect.runPromise(train(byName))
const axis: PcaAxis<Feature> = fit.axes.pc1
console.log(JSON.stringify(axis.eigenvalue.toFixed(2)))
```

Expected output

```json
"2.00"
```

## See also

- [Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

[`Stats.pca`](/foldy/docs/reference/stats/Stats.pca.md) · [`PcaOptions`](/foldy/docs/reference/stats/PcaOptions.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/pca.ts#L28)
