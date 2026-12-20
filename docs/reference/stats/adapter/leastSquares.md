# leastSquares

`@foldy/stats/adapter` · function

Solve a full-rank least-squares system by pivoted Householder QR. Provide one array per design column, including your own intercept if needed. The response and all columns must have the same length. Apply weights in advance.

```ts
import { leastSquares } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { leastSquares } from "@foldy/stats/adapter"

const design = [[1, 1, 1], [1, 2, 3]]
const { beta } = leastSquares(design, [4, 6, 8])
console.log(JSON.stringify(beta.map(x => Number(x.toFixed(2)))))
```

Expected output

```json
[2,2]
```

## Behavior

A synchronous helper for checked numerical arrays. It copies inputs and returns `beta` and the inverse information matrix `bread` in the original order. Rank deficiency throws `SingularDesign`. For sample preparation and inference use `Stats.ols`.

## TypeScript

```ts
(design: Columns, response: readonly number[]): LeastSquares
```

### Supporting types

```ts
type Columns = readonly (readonly number[])[];
```

```ts
interface LeastSquares {
    readonly beta: number[];
    readonly bread: number[][];
}
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md) · [`calculation`](/foldy/docs/reference/stats/adapter/calculation.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/qr.ts#L14)
