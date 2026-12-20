# Matrix

`@foldy/stats` · type

A square matrix indexed by selected names `K`. Use `columns` for axis order and `values[a][b]` for a cell of type `V`. `n` and `dropped` describe the common sample.

```ts
import type { Matrix } from "@foldy/stats"
```

## TypeScript

```ts
interface Matrix<K extends string, V> extends SampleSize {
    readonly columns: readonly K[];
    readonly values: Readonly<Record<K, Readonly<Record<K, V>>>>;
}
```

```ts
n: number
dropped: number
```

- [`Matrix.n`](/foldy/docs/reference/stats/Matrix/#member-n) — Number of rows retained for this calculation.
- [`Matrix.dropped`](/foldy/docs/reference/stats/Matrix/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`Matrix.columns`](/foldy/docs/reference/stats/Matrix/#member-columns) — Labels in the order used for both axes. The same complete rows contribute to every cell.
- [`Matrix.values`](/foldy/docs/reference/stats/Matrix/#member-values) — Read a symmetric cell as `values[x][y]` using column names. A correlation can be `null` for a constant column.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Matrix, type CorrelationMatrixOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const options: CorrelationMatrixOptions<Frame.Row<typeof data>, "a" | "b"> = {
  columns: $ => ({ a: $.x, b: $.y }),
}
const read = data.pipe(
  Stats.correlationMatrix(options),
  Effect.provide(Frame.local),
)
const result: Matrix<"a" | "b", number | null> = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.a.b))
```

Expected output

```json
-1
```

## See also

- [Plays and sales](/foldy/docs/correlation.md)

[`Stats.correlationMatrix`](/foldy/docs/reference/stats/Stats.correlationMatrix.md) · [`Stats.covarianceMatrix`](/foldy/docs/reference/stats/Stats.covarianceMatrix.md) · [`SampleSize`](/foldy/docs/reference/stats/SampleSize.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L119)
