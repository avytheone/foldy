# Describe a sample with missing readings

A service usually responds quickly. Could one slow request be pulling up the average? Compute the sample size, median, quartiles and largest reading in the same pass through the source. Save the program in the root after [setup](/foldy/docs/start.md) and run `bun sample.ts`.

## Read the sample size first

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const calls = Frame.fromRows([
  { ms: 10 }, { ms: 12 }, { ms: 14 }, { ms: 84 }, { ms: null },
])
const read = calls.pipe(
  Stats.describe({ value: $ => $.ms, maxRows: 1000 }),
  Effect.provide(Frame.local),
)
const { n, dropped, mean, median, q1, q3, max } = await Effect.runPromise(read)
console.log(JSON.stringify({ n, dropped, mean, median, q1, q3, max }))
```

```json
{"n":4,"dropped":1,"mean":30,"median":13,"q1":11.5,"q3":31.5,"max":84}
```

Five requests entered the analysis. Four contributed to every statistic. The mean is 30 ms, more than twice the median of 13 ms. The high value of 84 ms is worth tracing. Four observations give little information about the long-run tail.

## Check two assumptions

**A missing time can mean a timeout.** The default `missing: "drop"` excludes it. If that would hide the most severe delays, switch to `missing: "fail"` to stop with `StatsError`. Recover the reason for the missing reading before deciding what population to report.

**A percentile may fall between measurements.** Foldy interpolates quartiles here. For a threshold that was actually observed, use `Stats.empirical` and yield its `quantile` Effect. On this sample, the 50th percentile by that rule is 12 ms.

Change `maxRows` to 4. The fifth row exceeds the input cap before exclusions. An empty set of complete cases fails with `InsufficientData`. A single measured request has a mean, but the default sample variance is `null`. To compare several services, [group requests](/foldy/docs/group-report.md) and keep their denominators.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
