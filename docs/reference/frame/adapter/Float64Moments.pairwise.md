# Float64Moments.pairwise

`@foldy/frame/adapter` · function

Accumulate shared sums and triangular cross-products for `width` numeric columns on the same complete rows.

```ts
import { Float64Moments } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Float64Moments } from "@foldy/frame/adapter"

const state = Float64Moments.pairwise(2)
state.addBatch([[1, 2, 3], [3, 2, 1]], 0, 3)
console.log(JSON.stringify(state.pair(0, 1).correlation()))
```

Expected output

```json
-1
```

## Behavior

Call `addBatch(columns, start, end)` with a half-open range over aligned finite arrays. `pair(i, j)` returns a separate accumulator for two zero-based column indices. Validate the indices and remove incomplete rows first. Storage grows quadratically with the width.

## TypeScript

```ts
(width: number): { addBatch(columns: readonly (readonly number[])[], start: number, end: number): void; pair(i: number, j: number): Float64Moments; }
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Float64Moments`](/foldy/docs/reference/frame/adapter/Float64Moments.md) · [`Stats.covarianceMatrix`](/foldy/docs/reference/stats/Stats.covarianceMatrix.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/moments.ts#L27)
