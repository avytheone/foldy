# Category

`@foldy/stats` · type

A group label may be a string, boolean, bigint or finite number. Keep a single representation across inputs. Null can be handled by the sample policy.

```ts
import type { Category } from "@foldy/stats"
```

## TypeScript

```ts
type Category = string | number | boolean | bigint;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type FrameBootstrapMeanResult, type FrameBootstrapMeanOptions, type Category,
} from "@foldy/stats"

const data = Frame.fromRows<{ a: Category, x: number }>([
  { a: true, x: 1 }, { a: true, x: 3 }, { a: false, x: 5 },
])
const options: FrameBootstrapMeanOptions<Frame.Row<typeof data>> = {
  value: $ => $.x, clusterBy: $ => $.a,
  resamples: 100, random: { seed: 3 },
}
const read = data.pipe(
  Stats.bootstrapMean(options),
  Effect.provide(Frame.local),
)
const result: FrameBootstrapMeanResult = await Effect.runPromise(read)
console.log(JSON.stringify(result))
```

Expected output

```json
{"mean":3,"lower":2,"upper":5,"n":3,"dropped":0,"clusters":2}
```

## See also

- [Statistics API](/foldy/docs/stats-api.md)

[`Stats.anova`](/foldy/docs/reference/stats/Stats.anova.md) · [`Stats.chiSquareTest`](/foldy/docs/reference/stats/Stats.chiSquareTest.md) · [`Stats.bootstrapMean`](/foldy/docs/reference/stats/Stats.bootstrapMean.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L7)
