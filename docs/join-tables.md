# Join two tables without multiplying rows

Attach route names to trips. An unknown route must stay in the report. Two different names for the same key should stop the join. After [setup](/foldy/docs/start.md), save this as `join.ts` at the root and run `bun join.ts`.

## Declare the lookup constraint

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const trips = Frame.fromRows([
  { id: 1, route: "A" },
  { id: 2, route: "A" },
  { id: 3, route: "B" },
])
type Route = { route: string, name: string }

function enrich(routes: readonly Route[]) {
  const lookup = Frame.fromRows(routes).pipe(
    Frame.select($ => ({ route: $.route, line: $.name })),
  )
  const plan = trips.pipe(Frame.join(lookup, {
    on: ["route"], how: "left", cardinality: "many-to-one",
  }))
  return Frame.collect(plan).pipe(
    Effect.catchTag("DataViolation", e => Effect.succeed({ rule: e.rule })),
  )
}

const main = { route: "A", name: "Airport" }
const run = Effect.all({
  valid: enrich([main]),
  conflict: enrich([main, { route: "A", name: "Annex" }]),
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "valid":[
    {"id":1,"route":"A","line":"Airport"},
    {"id":2,"route":"A","line":"Airport"},
    {"id":3,"route":"B","line":null}
  ],
  "conflict":{"rule":"duplicate-join-key"}
}
```

The two A trips are legitimate. The right table promises at most one row per route. `Frame.join` checks this promise during execution. Neither a static type nor `Frame.check` inspects key values. The test read returns the rule to make the failure visible. In a job that writes a report, propagate the failure until the source has been corrected.

## Check the shape of the result

- `how: "left"` keeps trip 3. Its `line` is `null`, so the new column has type `string | null`. Use `"inner"` to keep matched trips only.
- `Frame.select` renames `name` and declares the output fields even for an empty lookup. Try `enrich([])`. Every trip remains, with a missing line.
- Keys with a missing component never match. Normalize the two key types and units before joining. The string `"1"` and the number `1` are different keys.

For `duplicate-join-key`, find the actual unit of the lookup. If names change with the timetable, either select one timetable before joining or include its revision in both inputs and in `on`. An unrestricted many-to-many join would multiply trips and any revenue attached to them.

## Test whether a match exists

Each trip should count once, even if a timetable has several departures on the same route. Choose `"semi"` to keep trips with at least one match, `"anti"` for trips with none. Both return the exact left row type in input order. The two tables can even use `id` for different things.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const trips = Frame.fromRows([
  { id: 11, route: 1 }, { id: 12, route: 1 },
  { id: 13, route: 2 }, { id: 14, route: null },
])
const timetable = Frame.fromRows([
  { id: "A", route: 1 }, { id: "B", route: 1 }, { id: "C", route: null },
])
const run = Effect.gen(function*() {
  const withRoute = yield* trips.pipe(
    Frame.join(timetable, { on: ["route"], how: "semi", cardinality: "many-to-many" }),
    Frame.collect,
  )
  const withoutRoute = yield* Frame.collect(Frame.join(trips, timetable, {
    on: ["route"], how: "anti", cardinality: "many-to-many",
  }))
  return { withRoute, withoutRoute }
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "withRoute": [{"id":11,"route":1},{"id":12,"route":1}],
  "withoutRoute": [{"id":13,"route":2},{"id":14,"route":null}]
}
```

A missing route never matches, even with a missing route on the right. With an empty timetable, `semi` keeps nothing and `anti` keeps every trip. Neither needs names for right-hand payloads. An empty left side returns no trips once both constraints pass.

Use `many-to-one` instead if a repeated route in the timetable is an error. Every join checks the declared cardinality, including unmatched keys. Here that change gives `duplicate-join-key`. Both sources contribute errors and required services.

Locally, one query reads the right side into a set of distinct complete keys. The left side can stream unless it promises unique keys. That check keeps seen keys and selected rows until the entire left input passes. The two queries above run independently. For a changing source, [choose a shared snapshot](/foldy/docs/streams-and-snapshots.md) explicitly.

For other matching rules see [unmatched rows on both sides](/foldy/docs/outer-reconciliation.md) and [the price in effect at a sale](/foldy/docs/prices-at-sale.md).

[Build a report from two CSV files](/foldy/docs/csv-report.md) to check the totals after the join. See [how row counts change](/foldy/docs/query-shape.md) and [the executor limits for Parquet joins](/foldy/docs/polars.md).

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
