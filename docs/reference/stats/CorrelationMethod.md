# CorrelationMethod

`@foldy/stats` · type

Pearson (default) measures linear association. Spearman uses average ranks for ties. Kendall’s tau-b compares concordant and discordant pairs, taking ties into account.

```ts
import type { CorrelationMethod } from "@foldy/stats"
```

## TypeScript

```ts
type CorrelationMethod = "pearson" | "spearman" | "kendall";
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Correlation, type CorrelationOptions, type CorrelationMethod,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const method: CorrelationMethod = "spearman"
const settings: CorrelationOptions = { method }
const read = data.pipe(
  Stats.correlation({ x: $ => $.x, y: $ => $.y, ...settings }),
  Effect.provide(Frame.local),
)
const result: Correlation = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.coefficient]))
```

Expected output

```json
["spearman",-1]
```

## See also

- [Plays and sales](/foldy/docs/correlation.md)

[`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md) · [`Stats.correlationMatrix`](/foldy/docs/reference/stats/Stats.correlationMatrix.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L14)
