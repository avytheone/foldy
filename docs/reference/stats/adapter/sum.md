# sum

`@foldy/stats/adapter` · function

Sum terms at indices 0 through `n - 1` with Neumaier compensation. An empty sum is zero. Supply a nonnegative integer count and finite, already scaled terms. Compensation reduces cancellation error but cannot prevent overflow.

```ts
import { sum } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { sum } from "@foldy/stats/adapter"

const values = [1e16, 1, -1e16]
const total = sum(values.length, i => values[i]!)
console.log(JSON.stringify(total))
```

Expected output

```json
1
```

## TypeScript

```ts
(n: number, at: (i: number) => number): number
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`binaryUnit`](/foldy/docs/reference/stats/adapter/binaryUnit.md) · [`result`](/foldy/docs/reference/stats/adapter/result.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/numbers.ts#L5)
