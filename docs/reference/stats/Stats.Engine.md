# Stats.Engine

`@foldy/stats` · type

Select a subset of the `Stats` functions for a typed dependency. With no type arguments the subset contains `bootstrapMean` and `pca`.

```ts
import type { Stats } from "@foldy/stats"
```

`Stats.Engine`

## TypeScript

```ts
type Engine<Methods extends keyof typeof Stats = "bootstrapMean" | "pca"> = Pick<typeof Stats, Methods>;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Column, type Statistic, type Description, type DescribeOptions } from "@foldy/stats"

const Row = Schema.Struct({ x: Schema.Number })
const field = Frame.field(Row, "x")
const value: Column<typeof Row.Type, number> = field
const engine: Stats.Engine<"describe"> = Stats
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const describe: Statistic<{ value: "number" }, DescribeOptions, Description> =
  engine.describe
const read = describe(data, { value }).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify((await Effect.runPromise(read)).mean))
```

Expected output

```json
2
```

## Behavior

The alias is a TypeScript `Pick`. No Effect service is installed and execution still needs the ordinary frame dependencies.

## See also

- [Statistics API](/foldy/docs/stats-api.md)

[`Stats`](/foldy/docs/reference/stats/Stats.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Stats.pca`](/foldy/docs/reference/stats/Stats.pca.md) · [`Stats.bootstrapMean`](/foldy/docs/reference/stats/Stats.bootstrapMean.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/index.ts#L118)
