# DescribeOptions

`@foldy/stats` · type

Choose the degrees of freedom subtracted when calculating variance. The `value` selector and sample controls come from the method’s other parameter types.

```ts
import type { DescribeOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface DescribeOptions {
    readonly ddof?: number;
}
```

- [`DescribeOptions.ddof`](/foldy/docs/reference/stats/DescribeOptions/#member-ddof) — Use a nonnegative safe integer. If `0 < n <= ddof` the mean is still available but variance, standard deviation and standard error are `null`. Default `1`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Description, type DescribeOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: null }, { x: 5 }])
const settings: DescribeOptions = { ddof: 1 }
const read = data.pipe(
  Stats.describe({ value: $ => $.x, ...settings }),
  Effect.provide(Frame.local),
)
const result: Description = await Effect.runPromise(read)
console.log(JSON.stringify({ n: result.n, mean: result.mean, variance: result.variance }))
```

Expected output

```json
{"n":2,"mean":3,"variance":8}
```

## Behavior

`ddof` is a nonnegative safe integer. The divisor is `n - ddof`. Use the default 1 for a sample estimate or 0 to describe the entire observed population.

## See also

- [Describe a sample with missing readings](/foldy/docs/describe-sample.md)

[`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Description`](/foldy/docs/reference/stats/Description.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/descriptive.ts#L26)
