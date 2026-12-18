# Which observations count?

How late is a bus on average? Four recorded arrivals give a mean delay of four minutes. The very same readings give six minutes when we average over routes. Before choosing a statistical method, say what gets one vote.

## Change the unit of observation

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const stops = Frame.fromRows([
  { route: "A", delay: 2 }, { route: "A", delay: 4 },
  { route: "A", delay: 0 }, { route: "B", delay: 10 },
  { route: "B", delay: null },
])
const routes = stops.pipe(
  Frame.groupBy($ => ({ route: $.route })),
  Frame.summarize($ => ({ delay: Frame.mean($.delay) })),
)
const run = Effect.gen(function* () {
  const a = yield* Stats.describe(stops, { value: $ => $.delay })
  const b = yield* Stats.describe(routes, { value: $ => $.delay })
  return {
    perStop: { n: a.n, missing: a.dropped, mean: a.mean },
    perRoute: { n: b.n, missing: b.dropped, mean: b.mean },
  }
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "perStop":{"n":4,"missing":1,"mean":4},
  "perRoute":{"n":2,"missing":0,"mean":6}
}
```

**A random recorded stop.** A has three chances to be picked, B has one. The total delay is 16 minutes across four observations.

**A random route with a reading.** A and B have equal weight. The route means are 2 and 10, so their average is 6. The second `dropped` is zero because both route means exist. The earlier aggregation has already hidden the incomplete stop. Carry the [counts alongside the means](/foldy/docs/group-report.md) when you need to audit coverage.

**A random passenger.** Neither calculation answers this question. You need passenger counts and a rule for how to weight the observations. No extra decimal places can recover that information.

## Separate a query from a statistical result

`Frame.mean` is an expression in a summary. You can group, filter and join its result before reading. `Stats.describe` runs an analysis when its Effect executes. Foldy projects the selected measurements and computes a report in memory. `maxRows` limits the input before missing observations are dropped. See [describing a sample](/foldy/docs/describe-sample.md).

In a paired calculation, such as a correlation, measurements must come from the same observation. Remove incomplete **pairs** together. Sorting two columns independently can manufacture a strong relationship between unrelated values. If an instrument stops recording during long delays, even a correctly paired sample can systematically underestimate delays.

## Decide how far to generalize

- **Describe these readings.** A standard deviation describes the spread of measured delays. A [distribution](/foldy/docs/distributions.md) can help you ask how often delays exceed a threshold.
- **Estimate a population quantity.** To attach a standard error or a [confidence interval](/foldy/docs/mean-tests.md) to a mean, you need a sampling story. Stops on one bus share traffic conditions. Treating them as independent can make the interval too narrow. Collect observations from independent journeys or design an analysis that accounts for clusters.
- **Predict another trip.** Compare a [model](/foldy/docs/statistical-models.md) with a simple baseline on trips held out of training. Include only features you will have when you make the prediction.

An Effect can succeed with a precise answer to the wrong question. `StatsError` can report insufficient data or an invalid option. It cannot tell you whether the sampled trips represent a future rush hour. Record the population, the unit, exclusions and the time interval with the result.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
