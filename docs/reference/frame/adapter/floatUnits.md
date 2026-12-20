# floatUnits

`@foldy/frame/adapter` · function

Represent a finite Float64 as a signed integer count of the smallest positive subnormal. Both signed zeroes map to `0n`.

```ts
import { floatUnits } from "@foldy/frame/adapter"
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
(value: number): bigint
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`fromUnits`](/foldy/docs/reference/frame/adapter/fromUnits.md) · [`interpolateFinite`](/foldy/docs/reference/frame/adapter/interpolateFinite.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/numeric.ts#L15)
