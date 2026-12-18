# Coming from pandas, Polars or SQL

Start with the question your query answers. Identify the key, the number of rows you expect and what a missing value means. Those choices can change a result even when the methods have familiar names.

## Translate the intention

| Familiar operation | In Foldy | Check before moving on |
| --- | --- | --- |
| `read_csv` | `Source.csv` | Supply a schema for the input text and the services for the path. [Read a file](/foldy/docs/csv.md). |
| `filter`, `WHERE` | `Frame.where` | The builder receives expressions. Only true survives. |
| `assign`, `with_columns` | `Frame.derive` | Use a second step to reference a new field. |
| `SELECT` | `Frame.select` | Pick fields and give them output names. |
| `groupby` followed by `agg` | `Frame.groupBy` and `Frame.summarize` | Keys remain ordinary columns in the result. |
| `transform`, `OVER` | `Frame.window` | Partition and order determine which rows contribute to each result. |
| `merge`, `JOIN` | `Frame.join` | Declare multiplicity and project away colliding names. |
| `head` | `Frame.preview` or `Frame.limit` | Preview reads rows. A limit is part of the plan. |

A Foldy frame has no implicit row index. If a sequence number or timestamp identifies a measurement, make it a field. To request rows in a given key order, add `Frame.indexBy("id").loc([3, 1])` to the plan. To carry information into another query, join on explicit keys.

## Two missing keys

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const calls = Frame.fromRows([{ id: 1 }, { id: null }])
const lookup = Frame.fromRows([
  { id: 1, name: "Central" },
  { id: null, name: "Unassigned" },
])
const plan = calls.pipe(Frame.join(lookup, {
  how: "left", on: ["id"], cardinality: "many-to-one",
}))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

```json
[{"id":1,"name":"Central"},{"id":null,"name":null}]
```

[pandas.merge](https://pandas.pydata.org/docs/reference/api/pandas.merge.html) can match missing keys. In Foldy the second row has no match. To implement an “unassigned” group, explicitly [choose a missing-value policy](/foldy/docs/missing-values.md) on both sides. A sentinel that also occurs in the real keys would join unrelated rows.

Add a second row with `id: 1` to the lookup. The declared multiplicity makes this a `duplicate-join-key` failure instead of silently counting the call twice. [Check both sides of a join](/foldy/docs/join-tables.md) before comparing totals.

## Count the groups, then check the totals

This fixture separates zero, a missing measure and a missing key. Run it in the [workspace](/foldy/docs/start.md) before translating a production report.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const events = Frame.fromRows([
  { service: "api", ms: 0 },
  { service: "web", ms: null },
  { service: null, ms: 12 },
])
const plan = events.pipe(
  Frame.groupBy($ => ({ service: $.service })),
  Frame.summarize($ => ({ total: Frame.sum($.ms), n: Frame.count() })),
  Frame.orderBy($ => [$.service.asc()]),
)
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

```json
[
  {"service":"api","total":0,"n":1},
  {"service":"web","total":null,"n":1},
  {"service":null,"total":12,"n":1}
]
```

There are **three** groups. Foldy retains the missing key. [pandas.DataFrame.groupby](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.groupby.html) drops it by default. Use `dropna=False` there when comparing results.

Both named services have one row. Only `api` has a measured zero. The Foldy sum for `web` is `null`. In the [Python Polars API](https://docs.pola.rs/api/python/stable/reference/expressions/api/polars.Expr.sum.html), summing a column with no present values gives zero. The Foldy executor `@foldy/polars` implements Foldy operations. Check a small example like this one when comparing a port with the original.

## Find the execution boundary

If you use [Polars expressions](https://docs.pola.rs/user-guide/concepts/expressions-and-contexts/), a projection and a grouped summary will look familiar. Foldy also encodes their phases in the [expression type](/foldy/docs/expressions.md). `Frame.collect` gives you an Effect. Running that Effect chooses a provided executor and brings rows into JavaScript. For repeatable output order add `Frame.orderBy` with a tie-breaker.

A frame backed by an array works with `Frame.local`. To run a native [Parquet query with Polars](/foldy/docs/polars.md), declare a compatible scan and provide the Polars layer. Finish by comparing small fixtures on [both paths](/foldy/docs/source-parity.md), including missing keys and an empty input.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md)
