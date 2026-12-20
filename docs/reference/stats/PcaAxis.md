# PcaAxis

`@foldy/stats` · type

`loadings` maps feature names to the weights of one standardized component. Divide its `eigenvalue` by the sum of the full spectrum for the explained share. Nearly equal eigenvalues can make individual directions unstable.

```ts
import type { PcaAxis } from "@foldy/stats"
```

## TypeScript

```ts
interface PcaAxis<C extends string> {
    readonly eigenvalue: number;
    readonly loadings: Readonly<Record<C, number>>;
}
```

- [`PcaAxis.eigenvalue`](/foldy/docs/reference/stats/PcaAxis/#member-eigenvalue) — Variance along this component in the standardized feature space.
- [`PcaAxis.loadings`](/foldy/docs/reference/stats/PcaAxis/#member-loadings) — Unit direction vector keyed by feature. Scores use these weights after training-based centering and scaling.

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

[`Stats.pca`](/foldy/docs/reference/stats/Stats.pca.md) · [`PcaFit`](/foldy/docs/reference/stats/PcaFit.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/pca.ts#L30)
