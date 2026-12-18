# Group requests and calculate a rate

Build one row per service with the mean latency and share of measured requests over 100 ms. Keep a service visible when all its readings are missing. Run `bun latency.ts` after [setup](/foldy/docs/start.md).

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

Filtering with `Frame.requireValues("ms")` before grouping removes the web service. Starting from a complete directory of services and [joining](/foldy/docs/join-tables.md) the results can also include services with no traffic at all.

Use [a window](/foldy/docs/query-shape.md) to keep individual requests beside a group statistic. For quartiles or spread of a single measurement, [describe a sample](/foldy/docs/describe-sample.md).

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`expr.isNotNull`](/foldy/docs/reference/frame/expr.isNotNull.md) · [`Frame.mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`Frame.share`](/foldy/docs/reference/frame/Frame.share.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
