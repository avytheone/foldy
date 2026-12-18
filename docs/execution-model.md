# From a plan to a result

If you use the same query twice, will you get the same answer? Count how often the source runs. This one returns a different delay on every read so we can see the boundary.

## Observe the read

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const source = Frame.fromEffect(Effect.sync(() => [{ delay: ++reads }]))
const plan = source.pipe(
  Frame.where($ => $.delay.gt(0)),
  Frame.select($ => ({ minutes: $.delay })),
)
const stages = Frame.explain(plan).nodes.map(node => node.kind)
const read = Frame.collect(plan)
const program = Effect.gen(function* () {
  yield* Frame.check(plan)
  const before = reads
  const first = yield* read
  const second = yield* read
  return { stages, before, first, second }
})
console.log(JSON.stringify(await Effect.runPromise(program.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "stages":["fromEffect","filter","select"],
  "before":0,
  "first":[{"minutes":1}],
  "second":[{"minutes":2}]
}
```

Building `plan` runs your expression builders. It records how to read and transform the data. `Frame.explain` walks this description synchronously. Its `nodes` are in dependency order. A join has two inputs, so the plan can be a graph.

`Frame.check` is an Effect. It asks a particular executor to prepare the plan. Our counter is still zero afterwards. An executor may reject an unsupported operation at this point. It cannot certify that a file exists or every key is unique without reading data.

`Frame.collect` gives you a reusable instruction to obtain rows. Each `yield* read` runs that instruction. Providing `Frame.local` once shares the executor. The counter shows that the two reads still happened separately.

## Choose where work happens

| Responsibility | Example |
| --- | --- |
| Source | `Frame.fromEffect` describes a read. `Source.csv` adds parsing and decoding. `Parquet.scan` describes columns in a file. |
| Plan | A filter, a projection and a summary specify the logical result. |
| Executor | `Frame.local` runs local sources. The Polars executor translates supported Parquet plans into native operations. |
| Consumer | `Frame.collect` builds an array. `Frame.run` feeds a sink. `Frame.write` asks for a native export. |
| Effect runtime | Resolves services, drives execution and reports success, failure or interruption. |

A regular file path means different things to different sources. The [CSV reader](/foldy/docs/csv.md) uses Effect’s file system and the local executor. A [Parquet scan](/foldy/docs/parquet.md) is a plan for a compatible executor. Merely changing the layer cannot turn a CSV byte stream into a Parquet scan.

## Who owns the result?

A variable holding a frame shares the query description. To repeat the calculation on identical rows, hold a [scoped snapshot](/foldy/docs/streams-and-snapshots.md) or save a versioned input. With `Frame.write`, the executor writes the file directly without first handing the entire result to your application.

The `requires` array in `Frame.explain` lists plan operations. Effect requirements such as a file system live in the [program type](/foldy/docs/effect-and-errors.md). A plan can need a service and also contain an operation that your chosen executor cannot implement.

## API in this code

[`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
