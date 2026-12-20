# fromUnits

`@foldy/frame/adapter` · function

Convert a rational count of binary units to Float64, rounding to nearest with ties to even. The denominator must be positive.

```ts
import { fromUnits } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { floatUnits, fromUnits } from "@foldy/frame/adapter"

const sum = floatUnits(4) + floatUnits(6)
console.log(JSON.stringify(fromUnits(sum, 2n)))
```

Expected output

```json
5
```

## Behavior

These are synchronous numeric primitives for adapters. Validate finite binary64 inputs yourself. One unit is `Number.MIN_VALUE`, or 2⁻¹⁰⁷⁴. Use `bigint` intermediates to avoid losing small contributions.

## TypeScript

```ts
(numerator: bigint, denominator: bigint): number
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`floatUnits`](/foldy/docs/reference/frame/adapter/floatUnits.md) · [`interpolateFinite`](/foldy/docs/reference/frame/adapter/interpolateFinite.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/numeric.ts#L26)
