# TestOptions

`@foldy/stats` · type

Common direction setting for tests. The meaning of the direction depends on the statistic and on the order of the input roles.

```ts
import type { TestOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface TestOptions {
    readonly alternative?: Alternative;
}
```

- [`TestOptions.alternative`](/foldy/docs/reference/stats/TestOptions/#member-alternative) — Choose `less` or `greater` for a prespecified directional test. Choose the direction before reading the outcomes. Default `"two-sided"`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type FisherExactResult, type TestOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: TestOptions = { alternative: "greater" }
const read = data.pipe(
  Stats.fisherExact({ group: $ => $.a, success: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: FisherExactResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.observed, result.oddsRatio]))
```

Expected output

```json
[[[2,1],[1,2]],4]
```

## Behavior

Set `alternative` to `"two-sided"` (default), `"less"` or `"greater"` before looking at the result. For differences, `greater` refers to `x - y` or the true group minus the false group. Swapping the two variables in a correlation leaves its sign unchanged.

## See also

- [Is the gain large enough?](/foldy/docs/mean-tests.md)

[`Alternative`](/foldy/docs/reference/stats/Alternative.md) · [`ConfidenceOptions`](/foldy/docs/reference/stats/ConfidenceOptions.md) · [`Stats.fisherExact`](/foldy/docs/reference/stats/Stats.fisherExact.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/inference.ts#L6)
