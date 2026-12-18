# Get started

Foldy lets you write typed data queries in TypeScript. Start with four rows of stock, find the titles that need reordering and run the query with Effect. You only need Git and [Bun](https://bun.sh/).

## Run the example

Use the repository while the packages are unpublished. Run these commands in a terminal.

```sh
git clone https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/frame/examples/shelf.ts
```

The [program](/foldy/docs/examples/frame/shelf.md) prints two rows, in this order.

| title | copies |
| --- | ---: |
| Relay | 1 |
| Orbit | 2 |

Why two? Mono has exactly three copies and Dunes has six.

A **filter** asks one yes-or-no question per row. We want counts strictly below three. Changing “below” to “at most” would include items right on the threshold.

**Filtering rows**. Which requests need a closer look? The log shows 40, 100 and 260 ms.

- Over 100 ms → 260 ms. Only one request crossed the threshold.
- At least 100 ms → 100 and 260 ms. Including the boundary doubles the number of requests to investigate.

## Write it yourself

Save this as `shop.ts` in the cloned repository root and run `bun shop.ts`. The install step linked `@foldy/frame` to the workspace. The unscoped npm package `foldy` is a different project.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const shelf = Frame.fromRows([
  { title: "Orbit", copies: 2 },
  { title: "Dunes", copies: 6 },
  { title: "Relay", copies: 1 },
  { title: "Mono", copies: 3 },
])

const query = shelf.pipe(
  Frame.where($ => $.copies.lt(3)),
  Frame.orderBy($ => [$.copies.asc(), $.title.asc()]),
)

const program = Frame.collect(query).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(program)))
```

```json
[{"title":"Relay","copies":1},{"title":"Orbit","copies":2}]
```

- `Frame.fromRows` infers the row type `{ title: string, copies: number }`. Misspell `copies` and TypeScript will flag it. Bun runs the code without type-checking it.
- `pipe` passes the result of one call into the next. In `Frame.where`, `$` names the current columns. `Frame.orderBy` puts the smallest count first and uses the title to break ties.
- The two operations leave the row type intact. `Frame.Row<typeof query>` lets you refer to it in your own code.

Change `lt(3)` to `lt(4)`. Predict the third row, then raise the threshold below to check.

[Open the interactive example](/foldy/docs/start/#demo-start)

## Check the types

Save a copy of the program before experimenting. From the repository root, ask the workspace compiler to check `shop.ts` directly. A successful check prints nothing.

```sh
node_modules/.bin/tsc --ignoreConfig --noEmit --target esnext \
  --module preserve --moduleResolution bundler --strict \
  --skipLibCheck --types node --allowImportingTsExtensions shop.ts
```

Replace `$.copies` with `$.copys` in one place. The error appears where the column is used. Change it back. The project-wide `bun run typecheck` covers the repository sources and leaves out scratch files at the root.

## When does it run?

Building the query records the steps. `Frame.collect` turns them into an Effect describing how to read the result. `Frame.local` supplies the executor for this in-memory data. `Effect.runPromise` starts the program. In an existing Effect application, use `yield* Frame.collect(query)` and [provide the layer once](/foldy/docs/layers.md).

This separation pays off when the data moves. A transformation written against these two columns can also work on a [CSV file](/foldy/docs/csv.md). The file adds decoding errors and a file system requirement. TypeScript carries those through the query.

## Choose a next step

- [Choose the packages for your report](/foldy/docs/why-foldy.md) and see what the compiler, the schema and the analyst each check.
- [Trace a pipeline and its types](/foldy/docs/thinking-in-frames.md) to see how each step changes the data.
- [Build a report from two files](/foldy/docs/csv-report.md) and check the exported result. For larger jobs, [put a limit in the right place](/foldy/docs/large-inputs/#put-a-limit-in-the-right-place).
- [Price a restock at Side B](/foldy/docs/order.md). The [course](/foldy/docs/side-b.md) starts with the same four titles and leads into statistics and forecasting.

## Versions

All Foldy libraries share one version. We use `0.0.*` for local builds. The first npm release will be `0.1.0`.

**All Foldy packages are experimental and unstable until 1.0.0.** APIs and behavior may change at any time without notice. Keep the revision and lockfile with any report you need to repeat.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/docs/reference/frame/expr.lt.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
