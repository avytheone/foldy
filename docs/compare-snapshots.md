# Compare two snapshots

Yesterday’s rate limits and today’s limits arrive in different orders. Produce a change log for the operator. Save as `changes.ts` after [setup](/foldy/docs/start.md), then run `bun changes.ts`.

## Separate identity from content

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const before = Frame.fromRows([
  { id: 1, limit: 50 }, { id: 2, limit: 80 }, { id: 3, limit: 30 },
])
const after = Frame.fromRows([
  { id: 3, limit: 30 }, { id: 1, limit: 75 }, { id: 4, limit: 40 },
])
const changes = Frame.diff(before, after, {
  key: ["id"], compare: ["limit"],
})
const read = Frame.collect(changes).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
const log = rows.map(row => ({
  id: row.key.id,
  change: row.kind,
  from: row.before?.limit ?? null,
  to: row.after?.limit ?? null,
}))
console.log(JSON.stringify(log.sort((a, b) => a.id - b.id)))
```

```json
[
  {"id":1,"change":"changed","from":50,"to":75},
  {"id":2,"change":"removed","from":80,"to":null},
  {"id":4,"change":"added","from":null,"to":40}
]
```

ID 3 moved but its limit stayed the same. ID 1 changed in place. Putting `limit` in `key` would make that edit look like a removal and an addition. To compare membership alone, use `compare: []`.

A `Frame.DiffRow` carries only the chosen fields. Check `row.kind` before accessing the previous or next version. Here we render the absence of a side as `null` and keep the change kind so it remains distinguishable from a missing limit.

## Verify the inputs before publishing

Add `{ id: 2, limit: 85 }` to `before`. The local executor fails with `duplicate-diff-key`. It cannot decide which limit belonged to yesterday. If limits are scoped by region, include the region in both inputs and use `key: ["region", "id"]`. Missing key values give `missing-diff-key`. See the [failure guide](/foldy/docs/troubleshooting.md).

Keep a distinct version of each input. Two reads of the same live source may observe the same revision or different ones. [Materialize](/foldy/docs/streams-and-snapshots.md) within a run or compare versioned files. The local comparison reads both versions. Polars does not currently implement `Frame.diff`.

To inspect selected IDs in the **original** table, try `after.pipe(Frame.indexBy("id").loc([4, 1]))`, then collect. It returns 4 followed by 1. Adding 2 to the request fails because the second version no longer contains it.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.diff`](/foldy/docs/reference/frame/Frame.diff.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
