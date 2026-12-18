# Find a requested title

A repeated label repeats the match. A missing label fails. Positions depend on the order of the shelf.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/indexing.ts
```

When copying this program, include these files in the same folder.

- [shelf.ts](/foldy/docs/examples/frame/shelf.md)

[frame/examples/indexing.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/indexing.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { shelf } from "./shelf.ts"

const ranked = shelf.pipe(Frame.orderBy($ => [$.copies.asc(), $.title.asc()]))
const pick = Frame.indexBy("title")
const report = Effect.all({
  requests: ranked.pipe(pick.loc(["Mono", "Relay", "Mono"]), Frame.collect),
  middle: ranked.pipe(Frame.slice(1, 3), Frame.collect),
  extremes: ranked.pipe(Frame.takeAt([-1, 0]), Frame.collect),
  unknown: ranked.pipe(pick.loc(["Unreleased"]), Frame.collect, Effect.result),
})

console.log(JSON.stringify(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))), null, 2))
```

A label travels with a row. A position counts from the start or end of the current ordering. Look up a ticket by its ID to follow the same ticket. Ask for the first row to follow whoever is next in line.

[Rows and expressions](/foldy/docs/queries.md)

## API in this code

[`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.indexBy`](/foldy/docs/reference/frame/Frame.indexBy.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.slice`](/foldy/docs/reference/frame/Frame.slice.md) · [`Frame.takeAt`](/foldy/docs/reference/frame/Frame.takeAt.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
