# Get started

Foldy lets you write typed data queries in TypeScript. Start with four rows of stock, find the titles that need reordering and run the query with Effect. Use Node.js 24 and npm. You can also run the TypeScript examples with [Bun](https://bun.sh/).

## Run the example

**Experimental public preview. Breaking changes are possible before 1.0.** Create an ESM project and install [`@foldy/frame`](https://www.npmjs.com/package/@foldy/frame) and Effect. The unscoped `foldy` package belongs to a different project.

```sh
mkdir foldy-demo
cd foldy-demo
npm init --yes
npm pkg set type=module
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0
```

The [stock query](/foldy/docs/examples/frame/shelf.md) below should return two rows in this order.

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

Save this as `shop.ts` in `foldy-demo`. Run `node shop.ts` or `bun shop.ts`.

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

- `Frame.fromRows` infers the row type `{ title: string, copies: number }`. Misspell `copies` and TypeScript will flag it. Neither Node.js nor Bun checks types when running this file.
- `pipe` passes the result of one call into the next. In `Frame.where`, `$` names the current columns. `Frame.orderBy` puts the smallest count first and uses the title to break ties.
- The two operations leave the row type intact. `Frame.Row<typeof query>` lets you refer to it in your own code.

Change `lt(3)` to `lt(4)`. Predict the third row, then raise the threshold below to check.

[Open the interactive example](/foldy/docs/start/#demo-start)

## Check the types

Install the TypeScript compiler and Node.js types in your project. A successful check of `shop.ts` prints nothing.

```sh
npm install --save-dev typescript@7 @types/node@24
npx tsc --ignoreConfig --noEmit --target esnext \
  --module preserve --moduleResolution bundler --strict \
  --skipLibCheck --types node --allowImportingTsExtensions shop.ts
```

Replace `$.copies` with `$.copys` in one place. The error appears where the column is used. Change it back.

## When does it run?

Building the query records the steps. `Frame.collect` turns them into an Effect describing how to read the result. `Frame.local` supplies the executor for this in-memory data. `Effect.runPromise` starts the program. In an existing Effect application, use `yield* Frame.collect(query)` and [provide the layer once](/foldy/docs/layers.md).

This separation pays off when the data moves. A transformation written against these two columns can also work on a [CSV file](/foldy/docs/csv.md). The file adds decoding errors and a file system requirement. TypeScript carries those through the query.

## Add packages for other guides

The first query only needs Frame and Effect. For other single-file programs, check their imports. Add the packages you use to the same project.

```sh
npm install --save-exact @foldy/io@0.1.0 @foldy/quality@0.1.0
npm install --save-exact @foldy/stats@0.1.0 @foldy/forecast@0.1.0
```

Forecast needs Stats. For [Parquet execution](/foldy/docs/polars.md), add Polars on a platform with a supported native binary. The examples also import `nodejs-polars` directly to create test files.

```sh
npm install --save-exact @foldy/io@0.1.0 @foldy/polars@0.1.0 nodejs-polars@0.26.2
```

## Run repository examples

Commands that start with `bun packages/` use files from the Foldy repository. In a separate directory, install Git and Bun, then run the same stock query from the tagged source.

```sh
git clone --branch v0.1.0 --depth 1 https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/frame/examples/shelf.ts
```

Run the other repository commands from `foldy/`. The workspace links all six libraries, including those used in the statistics and forecasting guides.

## Choose a next step

- [Choose the packages for your report](/foldy/docs/why-foldy.md) and see what the compiler, the schema and the analyst each check.
- [Trace a pipeline and its types](/foldy/docs/thinking-in-frames.md) to see how each step changes the data.
- [Build a report from two files](/foldy/docs/csv-report.md) and check the exported result. For larger jobs, [put a limit in the right place](/foldy/docs/large-inputs/#put-a-limit-in-the-right-place).
- [Price a restock at Side B](/foldy/docs/order.md). The [course](/foldy/docs/side-b.md) starts with the same four titles and leads into statistics and forecasting.

## Versions

Use the same version for all Foldy packages in a project.

Keep the lockfile with any report you need to repeat. Check the [0.1.0 release notes](https://github.com/avytheone/foldy/blob/v0.1.0/releases/0.1.0.md) for known limits.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/docs/reference/frame/expr.lt.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
