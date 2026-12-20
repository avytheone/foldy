# binaryUnit

`@foldy/stats/adapter` · function

Take the largest absolute input, round its base-2 exponent down and cap the exponent at 1023. Return the corresponding power of two as a scaling unit. Empty and all-zero arrays give 1. Validate finiteness first.

```ts
import { binaryUnit } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { binaryUnit } from "@foldy/stats/adapter"

const unit = binaryUnit([-9, 3])
console.log(JSON.stringify(unit))
```

Expected output

```json
8
```

## TypeScript

```ts
(values: readonly number[]): number
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`sum`](/foldy/docs/reference/stats/adapter/sum.md) · [`result`](/foldy/docs/reference/stats/adapter/result.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/numbers.ts#L35)
