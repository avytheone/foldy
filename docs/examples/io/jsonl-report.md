# Locate a broken line

Line three is missing units. Once corrected, the totals are one copy of Orbit and three of Relay.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/io/examples/jsonl-report.ts
```

[io/examples/jsonl-report.ts](https://github.com/avytheone/foldy/blob/main/packages/io/examples/jsonl-report.ts)

```ts
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const Sale = Schema.Struct({ title: Schema.String, units: Schema.Finite })
const daily = (path: string) => Source.jsonl(path, { schema: Sale }).pipe(
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({ sold: Frame.sum($.units) })),
  Frame.orderBy($ => [$.title.asc()]),
  Frame.collect,
  Effect.catchTag("RecordError", error => Effect.succeed({
    reason: error.reason, line: error.address.record,
  })),
)

const example = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const path = join(dir, "till.jsonl")
  const start = '{"title":"Relay","units":2}\n{"title":"Orbit","units":1}\n'
  yield* fs.writeFileString(path, start + '{"title":"Relay"}\n')
  const problem = yield* daily(path)
  yield* fs.writeFileString(path, start + '{"title":"Relay","units":1}\n')
  return { problem, corrected: yield* daily(path) }
})

const live = Layer.merge(Frame.local, NodeFiles.layerFileSystem)
console.log(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
```

JSON Lines puts one JSON value on each line. For an event log, read one object at a time and check it against a schema, the rules for the fields and types your program expects. You can point straight to a bad line.

[Read JSON Lines](/foldy/docs/io.md)

## API in this code

[`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`NodeFiles.layerFileSystem`](/foldy/docs/reference/io/node/NodeFiles.layerFileSystem.md)
