# Send the order as CSV

Read back the quoted title. A second attempt to create the same file reports TargetExists.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/io/examples/convert.ts
```

[io/examples/convert.ts](https://github.com/avytheone/foldy/blob/main/packages/io/examples/convert.ts)

```ts
import { deepStrictEqual } from "node:assert"
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const JsonRow = Schema.Struct({ title: Schema.String, copies: Schema.Finite })
const CsvRow = Schema.Struct({ title: Schema.String, copies: Schema.FiniteFromString })

export const exportList = (from: string, to: string) => Source.jsonl(from, { schema: JsonRow }).pipe(
  Frame.where($ => $.copies.lt(3)),
  Frame.run(Destination.csv(to, { schema: CsvRow, columns: ["title", "copies"] })),
)

const example = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const input = join(dir, "stock.jsonl")
  const output = join(dir, "reorder.csv")
  yield* fs.writeFileString(input, '{"title":"Dunes","copies":6}\n{"title":"Relay, Live","copies":1}\n')
  yield* exportList(input, output)
  const saved = yield* Source.csv(output, { schema: CsvRow }).pipe(Frame.collect)
  deepStrictEqual(saved, [{ title: "Relay, Live", copies: 1 }])
  const secondRun = yield* exportList(input, output).pipe(Effect.flip)
  return { csv: yield* fs.readFileString(output), secondRun: secondRun._tag }
})

const live = Layer.merge(Frame.local, NodeFiles.layer)
console.log(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
```

An encoder turns rows into bytes. A sink decides where those bytes go. Choose a stream for a client that can consume parts, or publish a complete file when readers must see the whole report at once.

[Write CSV and JSONL](/foldy/docs/destinations.md)

## API in this code

[`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/docs/reference/frame/expr.lt.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`NodeFiles.layer`](/foldy/docs/reference/io/node/NodeFiles.layer.md)
