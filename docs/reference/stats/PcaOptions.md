# PcaOptions

`@foldy/stats` · type

Set feature expressions, deterministic training order and component names. The only supported constant-column policy is rejection.

```ts
import type { PcaOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface PcaOptions<A extends object, C extends string, K extends string> {
    readonly columns: (fields: Frame.Fields<A>) => Readonly<Record<C, Frame.Expr<number>>>;
    readonly rowOrder: NonEmpty<OrderKey<A>>;
    readonly scale?: {
        readonly method: "z-score";
        readonly ddof: number;
    };
    readonly axes: NonEmpty<K>;
    readonly orient?: {
        readonly rule: "first-significant-loading";
        readonly tolerance: number;
    };
    readonly onConstant?: "reject";
    readonly maxRows?: number;
}
```

- [`PcaOptions.columns`](/foldy/docs/reference/stats/PcaOptions/#member-columns) — Select named finite numeric features for all training rows.
- [`PcaOptions.rowOrder`](/foldy/docs/reference/stats/PcaOptions/#member-rowOrder) — Use a nonempty list of keys that uniquely orders training rows.
- [`PcaOptions.scale`](/foldy/docs/reference/stats/PcaOptions/#member-scale) — Center and scale each feature before decomposition. Default `{"method":"z-score","ddof":1}`.
- [`PcaOptions.axes`](/foldy/docs/reference/stats/PcaOptions/#member-axes) — Give each requested component a distinct output name in order of decreasing variance.
- [`PcaOptions.orient`](/foldy/docs/reference/stats/PcaOptions/#member-orient) — In feature order, make the first loading with absolute value strictly above `tolerance` positive. Use a threshold in [0, 1). No qualifying loading gives `InvalidArgument`. Default `{"rule":"first-significant-loading","tolerance":1e-8}`.
- [`PcaOptions.onConstant`](/foldy/docs/reference/stats/PcaOptions/#member-onConstant) — A constant feature cannot be standardized. The only supported policy rejects it. Default `"reject"`.
- [`PcaOptions.maxRows`](/foldy/docs/reference/stats/PcaOptions/#member-maxRows) — Nonnegative safe integer. Without a cap, collection can consume all available memory. One extra row gives `Frame.OutputLimitExceeded` and no partial result.

### Supporting types

```ts
type NonEmpty<T> = readonly [
    T,
    ...ReadonlyArray<T>
];
```

```ts
type OrderKey<A> = Extract<{
    [K in keyof A]-?: A[K] extends Ordered ? K : never;
}[keyof A], string>;
```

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

## Behavior

`rowOrder` is a nonempty tuple of order keys that together uniquely identify every training row. Duplicates, missing keys and nonfinite or missing feature values give `InvalidObservation`. No rows are silently dropped. Need at least two rows and more than `scale.ddof`. Constant features give `ConstantSample`.

Supply unique, nonempty `axes` names in order of decreasing eigenvalue. Request at most as many axes as features. Z-score scaling defaults to `ddof: 1`. Orient each axis by making the first loading above the absolute tolerance (default 1e-8) positive. Tolerance must be in [0, 1).

## See also

- [Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

[`Stats.pca`](/foldy/docs/reference/stats/Stats.pca.md) · [`PcaInput`](/foldy/docs/reference/stats/adapter/PcaInput.md) · [`Stats.Pca`](/foldy/docs/reference/stats/Stats.Pca-model.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/pca.ts#L18)
