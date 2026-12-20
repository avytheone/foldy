# Window functions

A **window** lets each row use information from its neighbors while keeping the original rows. To calculate a change, identify the series, order it by time and check how far back the previous row really is.

**Window functions and lag**. The counter read 100 on Monday and 160 on Wednesday. Tuesday is missing.

- Since last reading → +60. The preceding row is Monday. The change spans two days.
- Since yesterday → Unknown. Check the previous date too. No Tuesday reading means no Wednesday-only change.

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

[Open the interactive example](/foldy/docs/window/#demo-window)

[Run both versions](/foldy/docs/examples/frame/window.md). Put `Frame.requireValues("copies")` **before** the window and Wednesday follows Monday. We can now report a drop of four **since the last count**. We still don’t know on which day the stock changed or whether any copies were returned.

Use a unique tie-breaker if several counts share a day. Window order defines neighbors. Add `Frame.orderBy` separately to present the final rows in a particular order. A second window can use the fields added by the first.

## Fill gaps within one title

Forward fill carries the last known observation into a gap. Backward fill borrows the next one. Only the former uses information already available at the time, assuming the observations arrived in order.

**Which value was available at noon?**. A gauge read 4 at 10:00 and 0 at 14:00. The noon reading is missing.

- Look back → 4. Forward fill carries the last observation to noon. The actual noon value remains unknown.
- Look ahead → 0. Backward fill uses the 14:00 reading. Using it to predict at noon would leak future information.
- Keep the gap → null. Use the original column to count missed observations.

On day 3 the shop tried to count Relay twice. Both readings are missing. Which number could a buyer have used that day? Keep the observed column and calculate the two alternatives beside it.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const counts = Frame.fromRows([
  { sku: "Relay", day: 1, id: 1, copies: null },
  { sku: "Relay", day: 2, id: 2, copies: 4 },
  { sku: "Relay", day: 3, id: 3, copies: null },
  { sku: "Relay", day: 3, id: 4, copies: null },
  { sku: "Relay", day: 5, id: 5, copies: 0 },
  { sku: "Relay", day: 6, id: 6, copies: null },
  { sku: "Orbit", day: 3, id: 7, copies: null },
])

const query = counts.pipe(
  Frame.window({
    partitionBy: $ => [$.sku],
    orderBy: $ => [$.day.asc(), $.id.asc()],
    derive: ($, w) => ({
      n: w.rowNumber(),
      twoBack: w.lag($.copies, 2),
      next: w.lead($.copies),
      priorCount: w.forwardFill($.copies),
      laterCount: w.backwardFill($.copies),
    }),
  }),
  Frame.collect,
  Effect.provide(Frame.local),
)

const rows = await Effect.runPromise(query)
console.log(JSON.stringify({
  n: rows.map(r => r.n),
  twoBack: rows.map(r => r.twoBack),
  next: rows.map(r => r.next),
  priorCount: rows.map(r => r.priorCount),
  laterCount: rows.map(r => r.laterCount),
}))
```

```json
{
  "n": [1, 2, 3, 4, 5, 6, 1],
  "twoBack": [null, null, null, 4, null, null, null],
  "next": [4, null, null, 0, null, null, null],
  "priorCount": [null, 4, 4, 4, 0, 0, null],
  "laterCount": [4, 4, 0, 0, 0, null, null]
}
```

- `w.rowNumber()` starts at 1 for each SKU. The two entries on day 3 use `id` to break the tie. For complete ties, the input order wins. Missing sort keys come last in either direction. String keys follow JavaScript UTF-16 order, independent of the system locale. A stable final key makes the same sequence reproducible after a file is rearranged.
- `w.lag(value, offset)` and `w.lead(value, offset)` look back and ahead by **rows**, counting missing readings. The default distance is 1. Use a positive safe integer. A position outside the partition gives `null`. Row 4 has four copies two rows back, even though row 3 has no count.
- `w.forwardFill(value)` uses the latest known value up to this row. `w.backwardFill(value)` uses the first known value from this row onward. Both preserve known values, including zero, `false` and empty strings. A missing property, `undefined` or `null` can be filled across any number of gaps within the partition. With no source in that direction, the result is `null`. Orbit cannot borrow Relay’s stock.

**Using later data.** On day 3 the latest available count was four. The zero comes from day 5. Backward fill and lead can help reconstruct a history, but feeding them into a forecast for day 3 would leak future information. Compare the original with the filled column before deciding what to publish.

**Which rows count as history?** Apply a [semi join](/foldy/docs/join-tables.md) on IDs 3 and 6 after the window. Their last known counts are 4 and 0. Move the join before the window and both become `null`, because the two measurements have left the input. The [price at sale time](/foldy/docs/prices-at-sale.md) example similarly keeps price changes in the timeline until after the fill.

**Rows and time.** Two rows can share a day, and there is no row for day 4. A rolling calculation over two rows and one over two calendar days would have different boundaries. Row offsets do not create missing dates or impose a maximum age. To check freshness, carry the observation time under the same condition and compare it with the current time. To stop propagation at a reset, include the reset period in `partitionBy`.

[Run the seven counts](/foldy/docs/examples/frame/ordered-window.md). The local executor buffers the input, sorts each partition once and reuses resolved gaps. Memory grows with the rows and filled columns. [Polars](/foldy/docs/polars.md) runs supported ordered windows inside its native plan and restores the input order.

## Keep the maximum on every row

For the highest observed stock alongside every count, use `frame: "whole-partition"` and `derive: ($, w) => ({ peak: w.max($.copies) })`. Omit `orderBy`. Relay gets five on all three days, including Tuesday. An all-null group gets `null`.

`partitionBy: () => []` puts the entire table in one partition. If you need only one result per title, use a [grouped summary](/foldy/docs/aggregation.md).

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
