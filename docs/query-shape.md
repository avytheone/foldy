# What does one row represent?

Both queries below ask for the longest delay on each route. An operations manager wants one line per route. A passenger wants to see that delay alongside the reading for their stop. The calculation is the same. The unit of the result changes.

## Reduce a group or annotate its members

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const calls = Frame.fromRows([
  { route: "T7", stop: 1, delay: 7 },
  { route: "T7", stop: 2, delay: 5 },
  { route: "M2", stop: 1, delay: 2 },
])
const peakByRoute = calls.pipe(
  Frame.groupBy($ => ({ route: $.route })),
  Frame.summarize($ => ({ peak: Frame.max($.delay) })),
  Frame.orderBy($ => [$.route.asc()]),
)
const atEachStop = calls.pipe(
  Frame.window({
    partitionBy: $ => [$.route],
    frame: "whole-partition",
    derive: ($, w) => ({ peak: w.max($.delay) }),
  }),
  Frame.orderBy($ => [$.route.asc(), $.stop.asc()]),
)
const answer = Effect.all({
  routes: Frame.collect(peakByRoute),
  stops: Frame.collect(atEachStop),
})
console.log(JSON.stringify(await Effect.runPromise(answer.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "routes":[{"route":"M2","peak":2},{"route":"T7","peak":7}],
  "stops":[
    {"route":"M2","stop":1,"delay":2,"peak":2},
    {"route":"T7","stop":1,"delay":7,"peak":7},
    {"route":"T7","stop":2,"delay":5,"peak":7}
  ]
}
```

In `routes` there is no single answer for `stop` or `delay`. The grouping key survives. The summary gives one value for the entire group. The intermediate type `Frame.Grouped` records an unfinished question. Finish it with `Frame.summarize` before collecting.

In `stops`, the window computes a value for the partition and attaches it to every input row. Stop 2 has a five-minute delay on a route with a seven-minute peak. Summing the repeated peaks would count the same delay twice.

## Predict the number of rows

| Question | Transformation | Output size |
| --- | --- | --- |
| Which calls were late? | `Frame.where` | At most the input count |
| What fields describe a call? | `Frame.select($ => …)` or `Frame.derive` | Same count |
| What happened per route? | `Frame.groupBy` and `Frame.summarize` | One per distinct key, zero on empty input |
| What happened across all routes? | `Frame.summarize` without grouping | One, even on empty input |
| What was the previous delay? | `Frame.window` with `w.lag` | Same count, with possible missing values |
| Is there a route in the timetable? | `Frame.join` with `how: "semi"` or `how: "anti"` | A subset of the original trips, even with repeated routes |
| What is the route name? | `Frame.join` with `how: "left"` and `cardinality: "many-to-one"` | Same count if the lookup passes validation |

When given a `Selection`, `Frame.select` can also choose rows before projecting them. A predicate can drop rows. A list of positions can reorder or repeat them.

Consider a lookup that lists **two** operators for T7. Each call now matches two rows. A many-to-many join makes the unit “one call and one operator”. This is useful if each operator gets an alert. It double-counts T7 in a subsequent total of passenger delays. [Choose a join constraint](/foldy/docs/join-tables.md) to make an unexpected second match an error.

## Order belongs to a question

A maximum ignores order. A previous reading makes sense only after choosing an ordering and a tie-breaker. The `orderBy` inside a window determines neighbors. A final `Frame.orderBy` determines what the reader sees. Filtering stops before a window can change the neighbor. Filtering afterwards can hide a row while keeping its effect.

Ask what the downstream consumer accepts. A model can often take the transformed frame directly. If a number should describe a whole group, either reduce the group first or make the group the unit of sampling. For a concrete denominator check, [build a grouped report](/foldy/docs/group-report.md).

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.max`](/foldy/docs/reference/frame/Frame.max.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
