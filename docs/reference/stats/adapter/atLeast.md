# atLeast

`@foldy/stats/adapter` · function

Check the number of usable observations against an inclusive minimum. Throws `InsufficientData` when `n < min`. Validate the counts before calling.

```ts
import { atLeast } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { calculation, result, atLeast } from "@foldy/stats/adapter"

const values = [5, 6]
const read = calculation(() => {
  atLeast(values.length, 2, "Slope")
  return result(values[1]! - values[0]!, "Slope")
})
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
1
```

## TypeScript

```ts
(n: number, min: number, name: string): void
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`readSample`](/foldy/docs/reference/stats/adapter/readSample.md) · [`calculation`](/foldy/docs/reference/stats/adapter/calculation.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L62)
