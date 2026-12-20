# Stats.adjustPValues

`@foldy/stats` · function

Adjust a family of p-values for multiple comparisons, preserving the original order and input array. Include every planned test, even those with a large p-value.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.adjustPValues(values, options)
pipe(values, Stats.adjustPValues(options))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### Direct call

```ts
import { Effect } from "effect"
import { Stats, type AdjustmentOptions } from "@foldy/stats"

const adjust: AdjustmentOptions = { method: "holm" }
const read = Stats.adjustPValues([0.3, 0.01, 0.02], adjust)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### In a pipe

```ts
import { Effect, pipe } from "effect"
import { Stats, type AdjustmentOptions } from "@foldy/stats"

const adjust: AdjustmentOptions = { method: "holm" }
const read = pipe([0.3, 0.01, 0.02], Stats.adjustPValues(adjust))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[0.3,0.03,0.04]
```

## Behavior

Returns an Effect with no service requirements. An empty array yields an empty array. A missing or unknown method and values outside [0, 1], including NaN, yield `InvalidArgument`.

## TypeScript

Overload 1

```ts
(options: AdjustmentOptions): (values: readonly number[]) => Adjusted
```

Overload 2

```ts
(values: readonly number[], options: AdjustmentOptions): Adjusted
```

### Supporting types

```ts
type Adjusted = Effect.Effect<ReadonlyArray<number>, StatsError>;
```

## See also

- [Comparing playlists](/foldy/docs/groups-and-ranks.md)

- [Choose a playlist](/foldy/docs/examples/stats/playlists.md)

[`AdjustmentOptions`](/foldy/docs/reference/stats/AdjustmentOptions.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/adjustment.ts#L13)
