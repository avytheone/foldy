# Pivot and unpivot

A **pivot** turns values of one field into column headings. Use it to compare categories side by side. The reverse operation puts each category on its own row for a chart or another calculation.

**Pivot and unpivot**. There were 8 web errors and 3 app errors on Monday. How should the table look?

- One day per row → Mon → web 8 · app 3. A wide table puts the two counts side by side for a human reader.
- One channel per row → 2 rows for Monday. A long table puts the channel in its own column. A chart can use that column for color.

The owner wants one row per album with two sales columns. The chart needs a separate row for each channel. Both views can share one calculation.

## Give each cell one value

Two in-store receipts mention Relay. Add them together before asking for a single `shop` cell.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const sales = Frame.fromRows([
  { title: "Relay", channel: "shop", units: 1 },
  { title: "Orbit", channel: "shop", units: 2 },
  { title: "Relay", channel: "web", units: 2 },
  { title: "Relay", channel: "shop", units: 1 },
])
const sheet = sales.pipe(
  Frame.groupBy($ => ({ title: $.title, channel: $.channel })),
  Frame.summarize($ => ({ copies: Frame.sum($.units) })),
  Frame.pivot({
    index: ["title"], columns: "channel", values: "copies",
    levels: ["shop", "web"], fill: 0,
  }),
  Frame.orderBy($ => [$.title.asc()]),
)
console.table(await Effect.runPromise(Frame.collect(sheet).pipe(Effect.provide(Frame.local))))
```

| title | shop | web |
| --- | ---: | ---: |
| Orbit | 2 | 0 |
| Relay | 2 | 2 |

`index` identifies a row. `columns` names the field whose values become columns. `levels` declares their names up front, so TypeScript knows the shape. `values` picks the cell content. A duplicate cell or an unexpected level fails with `DataViolation`.

## Decide what a blank means

No web sale for Orbit exists in this complete batch. `fill: 0` is appropriate. If the web export may be missing, use `fill: null`. An existing row with a null value stays null in either case.

## Send the rows to a chart

[The complete example](/foldy/docs/examples/frame/pivot.md) adds `Frame.unpivot({ columns: ["shop", "web"], namesTo: "channel", valuesTo: "copies" })`. Each album now generates two rows, in the order of `columns`. The zero for Orbit survives, as would a null.

The other fields stay on each row. Give `namesTo` and `valuesTo` different names that don’t collide with retained fields. You cannot recover individual receipts once you have [summed them](/foldy/docs/aggregation.md).

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.pivot`](/foldy/docs/reference/frame/Frame.pivot.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
