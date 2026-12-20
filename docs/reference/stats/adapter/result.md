# result

`@foldy/stats/adapter` · function

Return a finite number unchanged. Throw `NumericRange` for NaN or infinity, naming the intermediate result that overflowed. Apply after numerical work.

```ts
import { result } from "@foldy/stats/adapter"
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
(value: number, name: string): number
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`calculation`](/foldy/docs/reference/stats/adapter/calculation.md) · [`fail`](/foldy/docs/reference/stats/adapter/fail.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/error.ts#L44)
