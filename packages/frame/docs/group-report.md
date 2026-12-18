# Group requests and calculate a rate

Build one row per service with the mean latency and share of measured requests over 100 ms. Keep a service visible when all its readings are missing. Run `bun latency.ts` after [setup](start.md).

## Keep two counts

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const requests = Frame.fromRows([
  { service: "api", ms: 120 },
  { service: "api", ms: null },
  { service: "api", ms: 60 },
  { service: "web", ms: null },
])
const report = requests.pipe(
  Frame.groupBy($ => ({ service: $.service })),
  Frame.summarize($ => ({
    requests: Frame.count(),
    measured: Frame.countWhere($.ms.isNotNull()),
    mean: Frame.mean($.ms),
    slow: Frame.share($.ms.gt(100)),
  })),
  Frame.orderBy($ => [$.service.asc()]),
)
const read = Frame.collect(report).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

```json
[
  {"service":"api","requests":3,"measured":2,"mean":90,"slow":0.5},
  {"service":"web","requests":1,"measured":0,"mean":null,"slow":null}
]
```

The API received three requests and measured two. One measured request exceeded 100 ms. `Frame.share` divides one by two because `$.ms.gt(100)` is unknown for the missing value. The web service has no measured requests. Its share and mean are both `null`.

## Change the denominator deliberately

For the share of **all** requests known to be slow, replace `Frame.share($.ms.gt(100))` with `Frame.ratio(Frame.countWhere($.ms.gt(100)), Frame.count())`. That gives one third for the API. It is a lower bound on the actual slow fraction if the missing requests could also be slow.

Filtering with `Frame.requireValues("ms")` before grouping removes the web service. Starting from a complete directory of services and [joining](join-tables.md) the results can also include services with no traffic at all.

Use [a window](query-shape.md) to keep individual requests beside a group statistic. For quartiles or spread of a single measurement, [describe a sample](../../stats/docs/describe-sample.md).
