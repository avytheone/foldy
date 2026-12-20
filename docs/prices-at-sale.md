# Which price applied at the sale?

A backward as-of lookup finds the latest change for the same key at or before an event. A later change is ineligible, even if it is closer. Decide whether a change at the exact same instant takes effect immediately.

**The last applicable change**. A limit rose from 40 to 60 at 10:00 and to 80 at 10:15. Which limit applies to a request stamped 10:00?

- Include equal times → 60. The first change takes effect immediately. The next one is still in the future.
- Strictly earlier → 40. Both changes are too late when the update must precede the request.

Side B sells Relay (R) at 09:00 and 10:00. It was free from 08:00 and cost 1,200 cents from 10:00. A sale of Orbit (O) at 10:00 precedes its first price at 11:00. The shop accepts a quote for up to two hours. All times here are UTC on March 1, 2026.

## Find the latest change

Start with the timestamps alone. Interleave price changes and sales within each SKU in an [ordered window](/foldy/docs/window.md). A missing sale ID marks a price change. At equal times put changes first, then sales by ID. Carry the last effective timestamp forward. The sale rows return in their original order.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

// Minutes since 08:00 in a single time zone. Only price changes carry a timestamp in "quote".
const events = Frame.fromRows([
  { sku: "R", minute: 120, sale: 1, quote: null },
  { sku: "R", minute: 60, sale: 2, quote: null },
  { sku: "R", minute: 0, sale: null, quote: 0 },
  { sku: "R", minute: 120, sale: null, quote: 120 },
])
const lookup = events.pipe(
  Frame.window({
    partitionBy: $ => [$.sku],
    orderBy: $ => [$.minute.asc(), $.sale.isNull().desc(), $.sale.asc()],
    derive: ($, w) => ({ latest: w.forwardFill($.quote) }),
  }),
  Frame.requireValues("sale"),
  Frame.select($ => ({ sale: $.sale, ageMinutes: $.minute.sub($.latest) })),
)
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(lookup).pipe(Effect.provide(Frame.local)))))
```

```json
[{"sale":1,"ageMinutes":0},{"sale":2,"ageMinutes":60}]
```

Change the middle sort key to `$.sale.isNull().asc()`. Sale 1 now sees the earlier price, aged 120 minutes. Sorting entries by ID alone would leave the equal-time policy implicit. Backward filling in ascending time would use future information.

## Define the price lookup separately

Foldy has no dedicated as-of operator. The [complete program](/foldy/docs/examples/quality/prices-at-sale.md) composes `Frame.concat`, `Frame.window` and `Frame.join`. Its `atSale` function implements these rules with public Frame operations.

- Use one valid ID per sale, a known SKU and effective instant on each price, and Unix milliseconds for both clocks. Parse explicit offsets before matching. Sales with a missing SKU or timestamp stay unpriced.
- Select the largest `effectiveAt` for that SKU satisfying `effectiveAt <= soldAt` when `includeEqual` is true, or `effectiveAt < soldAt` otherwise. Measure age as `soldAt - effectiveAt`. Require a non-negative safe integer `maxAgeMs`. The upper bound is inclusive. Zero allows only an exact match when equality is enabled.
- Carry just the timestamp. Fetch the entire price row by `(sku, effectiveAt)` in a `many-to-one` left join. Any repeated complete key makes the price history ambiguous, even for equal amounts or unused quotes. Reject it with `DataViolation` and rule `duplicate-join-key`. Avoid mixing fields from different revisions.
- Preserve sale order and count. Return `null` for the matched time, amount and presence flag when no price qualifies. A zero price is known. A dedicated Frame implementation could search sorted quote times per key directly and would need to retain both inputs’ errors and services.

## Decide whether to accept the sales

```sh
bun packages/quality/examples/prices-at-sale.ts
```

| Sale | SKU | Time | Cents | Reason |
| ---: | --- | --- | ---: | --- |
| 1 | R | 10:00 | 1200 | Equality is included |
| 2 | R | 09:00 | 0 | Free for the first two hours |
| 3 | R | 12:00 | 1200 | Exactly two hours old |
| 4 | R | 12:00:00.001 | null | Too old by one millisecond |
| 5 | O | 10:00 | null | Only a later quote exists |

The join keeps all five sales. The application asks [Quality](/foldy/docs/quality.md) to require `matched`, a flag added to every price before the join. `Quality.profile` finds two missing flags. `Quality.assess` reports the failure and `Quality.enforce` returns `QualityRejected`. This check is optional. A different application could send the two sales for review.

The local `review` function reads each source once. It materializes the prices for two uses, then the matched sales for a profile and a preview. This takes memory for both snapshots and the ordered timeline. With stable Parquet inputs, Polars can run `atSale` on already parsed timestamps and profile the result directly. Separate queries may read the files again. The local snapshot wrapper requires `Frame.local`.

[Reconcile two lists](/foldy/docs/outer-reconciliation.md) · [Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md) · [`expr.desc`](/foldy/docs/reference/frame/expr.desc.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
