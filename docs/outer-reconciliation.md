# Reconcile both sides of a stock count

A full outer join keeps matched pairs and every unmatched row from either input. For a key found on just one side, the other side contributes missing values. A count of zero is a measurement. A missing count means nobody supplied one.

**Keeping both sides**. A register lists devices X and Y. A scan found Y and Z. Which devices appear in a reconciliation?

- Start from the register → X, Y. Y is present. X needs investigation. The scan of Z stays outside the register.
- Include unregistered devices → X, Y, Z. Append only scan results with no match. Y still appears once.

The Side B list says two copies of Relay (R) and zero of Dunes (D). The count finds four copies of Orbit (O) and one of Relay. A left join alone would miss Orbit. A [diff](/foldy/docs/compare-snapshots.md) would omit unchanged rows and requires complete keys. The owner needs to see every line.

## Put the two parts together

Use the existing [join modes](/foldy/docs/join-tables.md) to implement this particular full join. Start from the list. Append just the count rows with no match, in their original order. Project the same columns before `Frame.concat`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const list = Frame.fromRows([{ sku: "R", listed: 2 }, { sku: "D", listed: 0 }])
const stock = Frame.fromRows([{ sku: "O", counted: 4 }, { sku: "R", counted: 1 }])
const key = { on: ["sku"], cardinality: "one-to-one" } as const

const listed = list.pipe(Frame.join(stock, { ...key, how: "left" }))
const extra = stock.pipe(
  Frame.join(list, { ...key, how: "anti" }),
  Frame.select($ => ({ sku: $.sku, listed: Frame.literal(null), counted: $.counted })),
)
const rows = Frame.concat(listed, extra)
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(rows).pipe(Effect.provide(Frame.local)))))
```

```json
[
  {"sku":"R","listed":2,"counted":1},
  {"sku":"D","listed":0,"counted":null},
  {"sku":"O","listed":null,"counted":4}
]
```

For R, investigate the discrepancy of one. Count D before saying its stock is zero. Add O to the list only after confirming the SKU.

## Specify the full join separately

This example uses `left`, `anti` and `concat`. There is no `how: "full"` option. A dedicated operation would need the following contract.

- Keep one copy of each key component, taken from the present side. The key type includes values from either side. Both sets of non-key fields become nullable. Rename overlapping payloads first. If a payload may already be missing, add a presence flag to each input before joining.
- Missing key components never match, even across two missing rows. Keep both unmatched occurrences. An empty side leaves every row of the other side. Require declared field names to supply the missing cells.
- Check the original left and right cardinality before output. Here both sides promise one row per known SKU. In the reversed branch a one-sided constraint would also reverse. With repeats allowed, emit every pair in left order, breaking ties in right order. Append unmatched right rows in right order. Never pick an arbitrary winner.
- Keep source errors and service requirements from both inputs. A native implementation could track matched right positions while building pairs and avoid a second join.

## Read each source once

Run [the full program](/foldy/docs/examples/frame/outer-reconciliation.md) from the root. It also includes two missing SKUs and gets **five rows**. The counts 7 and 8 stay separate. A duplicate known SKU fails with `duplicate-join-key`, including an unmatched duplicate.

```sh
bun packages/frame/examples/outer-reconciliation.ts
```

The two branches refer to each input twice. The program uses `Frame.withMaterialized` locally on both inputs, reading each source once and keeping both tables in memory. It consumes the result inside the callbacks. For stable Parquet files, the same composition can run directly on Polars without local snapshots. Allow for additional reads to validate cardinality and run both branches.

[Match prices by time](/foldy/docs/prices-at-sale.md) · [Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.literal`](/foldy/docs/reference/frame/Frame.literal.md) · [`Frame.concat`](/foldy/docs/reference/frame/Frame.concat.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
