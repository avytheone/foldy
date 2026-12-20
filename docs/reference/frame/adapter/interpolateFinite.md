# interpolateFinite

`@foldy/frame/adapter` · function

Interpolate between finite endpoints using a binary64 fraction in [0, 1]. Integer intermediates avoid overflow in the endpoint difference.

```ts
import { interpolateFinite } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { interpolateFinite } from "@foldy/frame/adapter"

const midpoint = interpolateFinite(-1e308, 1e308, 0.5)
console.log(JSON.stringify(midpoint))
```

Expected output

```json
0
```

## Behavior

These are synchronous numeric primitives for adapters. Validate finite binary64 inputs yourself. One unit is `Number.MIN_VALUE`, or 2⁻¹⁰⁷⁴. Use `bigint` intermediates to avoid losing small contributions.

## TypeScript

```ts
(lower: number, upper: number, fraction: number): number
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`floatUnits`](/foldy/docs/reference/frame/adapter/floatUnits.md) · [`fromUnits`](/foldy/docs/reference/frame/adapter/fromUnits.md) · [`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/numeric.ts#L52)
