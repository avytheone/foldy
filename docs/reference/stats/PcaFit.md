# PcaFit

`@foldy/stats` · type

`spectrum` contains the full eigenvalue sequence. `axes` contains the requested named components. The fit keeps feature transforms so new rows can use training centers and scales.

```ts
import type { PcaFit } from "@foldy/stats"
```

## TypeScript

```ts
interface PcaFit<in out A extends object, C extends string, K extends string> {
    readonly axes: Readonly<Record<K, PcaAxis<C>>>;
    readonly spectrum: ReadonlyArray<number>;
    readonly [modelInput]?: (row: A) => A;
    readonly [model]: {
        readonly expressions: ScopedColumns<number, C>;
        readonly features: ReadonlyArray<Feature<C>>;
    };
}
```

- [`PcaFit.axes`](/foldy/docs/reference/stats/PcaFit/#member-axes) — Requested components in decreasing order of eigenvalue, keyed by their declared names.
- [`PcaFit.spectrum`](/foldy/docs/reference/stats/PcaFit/#member-spectrum) — All eigenvalues of the correlation matrix, largest first. Divide an axis eigenvalue by their sum to get its share of total variance.

### Supporting types

```ts
interface Feature<C extends string> {
    readonly name: C;
    readonly unit: number;
    readonly origin: number;
    readonly offset: number;
    readonly deviation: number;
}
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

[`Stats.pca`](/foldy/docs/reference/stats/Stats.pca.md) · [`PcaAxis`](/foldy/docs/reference/stats/PcaAxis.md) · [`Stats.project`](/foldy/docs/reference/stats/Stats.project.md) · [`ScopedColumns`](/foldy/docs/reference/frame/adapter/ScopedColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/pca.ts#L46)
