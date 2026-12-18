# Window functions

A **window** lets each row use information from its neighbors while keeping the original rows. To calculate a change, identify the series, order it by time and check how far back the previous row really is.

<!-- idea:window -->

On Monday the shelf held five copies of Relay. On Wednesday it held one. Nobody counted on Tuesday. Can we say four copies sold overnight?

## Find the previous row

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const counts = Frame.fromRows([
  { title: "Relay", day: 1, copies: 5 },
  { title: "Relay", day: 2, copies: null },
  { title: "Relay", day: 3, copies: 1 },
])

const daily = counts.pipe(
  Frame.window({
    partitionBy: $ => [$.title],
    orderBy: $ => [$.day.asc()],
    derive: ($, w) => ({ prior: w.lag($.copies) }),
  }),
  Frame.where($ => $.day.eq(3)),
)
console.table(await Effect.runPromise(Frame.collect(daily).pipe(Effect.provide(Frame.local))))
```

`partitionBy` starts a fresh sequence for each title. `orderBy` puts days in order inside that sequence. `w.lag` takes the previous value. Wednesday’s `prior` is `null` because Tuesday’s count is missing. The first row in each sequence also has no predecessor.

## Move a filter and the question changes

Which row precedes Wednesday? Change the input **before** the window. To see the sequence, keep all days after the window and compute `drop` with `$.prior.sub($.copies)`.

<!-- interactive -->

[Run both versions](../examples/window.ts). Put `Frame.requireValues("copies")` **before** the window and Wednesday follows Monday. We can now report a drop of four **since the last count**. We still don’t know on which day the stock changed or whether any copies were returned.

Use a unique tie-breaker if several counts share a day. Window order defines neighbors. Add `Frame.orderBy` separately to present the final rows in a particular order. A second window can use the fields added by the first.

## Keep the maximum on every row

For the highest observed stock alongside every count, use `frame: "whole-partition"` and `derive: ($, w) => ({ peak: w.max($.copies) })`. Omit `orderBy`. Relay gets five on all three days, including Tuesday. An all-null group gets `null`.

`partitionBy: () => []` puts the entire table in one partition. If you need only one result per title, use a [grouped summary](aggregation.md).

[Why a record shop? Introduction to the Side B course](side-b.md)
