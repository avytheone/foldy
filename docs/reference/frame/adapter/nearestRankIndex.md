# nearestRankIndex

`@foldy/frame/adapter` · function

Find the zero-based index of the first empirical CDF step at or above `p`. Supply a positive sample length `n` and a probability in [0, 1].

```ts
import { nearestRankIndex } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { nearestRankIndex } from "@foldy/frame/adapter"

console.log(JSON.stringify(nearestRankIndex(25, 7 / 25)))
```

Expected output

```json
6
```

## Behavior

Validate inputs first. This helper compares on the probability scale, so `7 / 25` selects index 6 even though multiplying it back by 25 rounds slightly above seven.

## TypeScript

```ts
(n: number, p: number): number
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md) · [`QuantileSpec`](/foldy/docs/reference/frame/adapter/QuantileSpec.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/numeric.ts#L47)
