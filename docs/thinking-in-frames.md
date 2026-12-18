# Thinking in Frames

A bus operator wants to know which route runs late most often. Before you choose a function, finish this sentence. **One row represents …** Here it is one scheduled arrival at a stop. In the answer it will be one route.

## Sketch the result first

Count an arrival as late when the delay exceeds five minutes. A missing reading tells us nothing about punctuality. On route T7 the delays were 7, unknown and 5. Only one of the two measured arrivals was late. Report the denominator next to the share so that readers can see how much evidence they have.

Step through the query. The code names the change, the type describes the rows available to the next step, and the table shows what you would read **if you stopped there**.

[Open the interactive example](/foldy/docs/thinking-in-frames/#demo-pipeline)

## Run the whole query

After [setup](/foldy/docs/start.md), save this as `routes.ts` at the root and run `bun routes.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const calls = Frame.fromRows([
  { route: "T7", delay: 7 },
  { route: "T7", delay: null },
  { route: "T7", delay: 5 },
  { route: "M2", delay: 2 },
])
const known = calls.pipe(Frame.requireValues("delay"))
const timed = known.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
const report = timed.pipe(
  Frame.groupBy($ => ({ route: $.route })),
  Frame.summarize($ => ({ n: Frame.count(), lateShare: Frame.share($.late) })),
  Frame.orderBy($ => [$.route.asc()]),
)

const read = Frame.collect(report).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

```json
[{"route":"M2","n":1,"lateShare":0},{"route":"T7","n":2,"lateShare":0.5}]
```

Among these observations, T7 has one delay over five minutes in two arrivals and M2 has none in one. That is too little evidence to rank the full schedules. `Frame.share` returns `number | null` in both versions, since a share without known answers is undefined.

No row in the output has a `delay`. Once we ask for a result **per route**, there is no single delay to put there. `Frame.groupBy` records the keys. `Frame.summarize` specifies how to reduce all the observations for each key. Together they change what one row means.

## Read the type as a contract

Hover over `timed` in your editor. The planner still has one row per measured arrival. `Frame.Row<typeof timed>` has `route: string`, `delay: number` and `late: boolean`. A later `Frame.select` can keep just two of those fields. Trying to use a discarded field in the next step is a type error.

A frame carries two more pieces of information.

| Part of `Frame<A, E, R>` | Here | With an external input |
| --- | --- | --- |
| `A` | Current row | Decoded fields, then the fields produced by each step |
| `E` | `never` | Failures of the source and decoder |
| `R` | `never` | Services needed to read the source |

Most transformations change only `A`. Combining two frames brings both sets of errors and requirements. `Frame.collect` adds the executor and the possibility that execution itself fails. `Effect.provide(Frame.local)` supplies the executor. The last line runs the Effect.

## Decide what to keep

Storing `timed` in a variable shares a **plan**. Each run can read fresh input. To inspect it without reading, use `Frame.explain(timed)`. To answer two questions about the very same observations, take a [snapshot](/foldy/docs/streams-and-snapshots.md).

Try removing `Frame.requireValues("delay")` by deriving from `calls` directly. T7 still has a late share of 0.5, but `n` becomes 3. `Frame.share` skips unknown predicates and `Frame.count` counts every row. Which denominator should a reader see? If a route has no readings at all, the first version drops that route. The second keeps it with a null share.

How did `delay` get its type `number | null`? Follow the incoming data through [rows, columns and schemas](/foldy/docs/rows-and-schemas.md).

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.share`](/foldy/docs/reference/frame/Frame.share.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
