# ChiSquareOptions

`@foldy/stats` · type

The default `maxCells` is 1,000,000. It must be a positive safe integer. Check the product of category counts before allocation. Yates’s continuity correction (`correction: true`) is available only for 2 × 2 tables and defaults to off. Violations yield `InvalidArgument`.

```ts
import type { ChiSquareOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface ChiSquareOptions {
    readonly correction?: boolean;
    readonly maxCells?: number;
}
```

- [`ChiSquareOptions.correction`](/foldy/docs/reference/stats/ChiSquareOptions/#member-correction) — Yates’ continuity correction is available only for 2 × 2 tables. Default `false`.
- [`ChiSquareOptions.maxCells`](/foldy/docs/reference/stats/ChiSquareOptions/#member-maxCells) — Positive safe integer. Reject a larger table before allocating the cells. Default `1000000`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type ChiSquareResult, type ChiSquareOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: ChiSquareOptions = { maxCells: 4 }
const read = data.pipe(
  Stats.chiSquareTest({ row: $ => $.a, column: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: ChiSquareResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, result.minExpected]))
```

Expected output

```json
[1,1.5]
```

## See also

- [Invitations and purchases](/foldy/docs/proportions.md)

[`Stats.chiSquareTest`](/foldy/docs/reference/stats/Stats.chiSquareTest.md) · [`ChiSquareResult`](/foldy/docs/reference/stats/ChiSquareResult.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L107)
