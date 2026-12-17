# Your first query

A **frame** is a table with a plan for reading it. A filter is one yes-or-no question per row. Give it a column and a rule, and it keeps the rows where the rule holds. You can try it on an array.

<!-- idea:filter -->

It’s five minutes to closing at Side B. The distributor wants tonight’s order. Which albums have fewer than three copies left?

## Run the example

> **All Foldy packages are experimental and unstable until 1.0.0.** APIs and behavior may change at any time without notice.

All Foldy libraries share one version. We use `0.0.*` for local builds. The first npm release will be `0.1.0`.

To run the example from the repository, install Git and [Bun](https://bun.sh/), then run these commands in a terminal.

```sh
git clone https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/frame/examples/shelf.ts
```

You should see two rows, in this order.

| title | copies |
| --- | ---: |
| Relay | 1 |
| Orbit | 2 |

Dunes has six copies. Mono has exactly three, so it misses the cutoff. Open [shelf.ts](../examples/shelf.ts), change `lowStock(3)` to `lowStock(4)` and run the last command again. Mono should appear below Orbit.

<!-- interactive -->

## Write it yourself

Save the code below as `shop.ts` in the repository root and run it with `bun shop.ts`. You can import `@foldy/frame` because `bun install` linked it from the repository.

Look for the [`@foldy` prefix on npm](https://www.npmjs.com/org/foldy). The package named `foldy` belongs to a different project.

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
console.table(await Effect.runPromise(program))
```

A **row** describes one album. A **column** is a field like `copies` across all albums. A **frame** describes how to turn the input rows into the table you want.

1. `Frame.fromRows` gives the table a row type. Try misspelling `copies` in the query. Your editor can catch that before the program runs.
2. `pipe` passes the result of each step to the next. `Frame.where` keeps rows where `copies < 3`. The `$` argument gives you expressions for the current columns. You can rename it to `row`.
3. `Frame.orderBy` puts the scarcest title first. If two albums have the same count, the title breaks the tie.

The same `Frame` import lets you [add a column](order.md) with `Frame.derive`, [group receipts](aggregation.md) with `Frame.groupBy` and inspect the row type with `Frame.Row<typeof query>`.

## When does it run?

`Frame.collect` turns the query into an **Effect**, a description of work that can succeed or fail. It needs one service to do the work, an executor. `Frame.local` is a **Layer** that supplies that service for in-memory data.

The final `Effect.runPromise` starts the program and returns a promise for the rows. If you already use Effect, keep the query inside your program with `yield* Frame.collect(query)` and supply the [layer at the application boundary](layers.md).

Now we know what’s running low. [How many copies should we order, and what will they cost?](order.md)

[Why a record shop? Introduction to the Side B course](side-b.md)
