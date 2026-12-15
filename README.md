# <img src="packages/www/public/mark.svg" width="32" height="32" alt="" /> Foldy

[Documentation](https://avytheone.github.io/foldy/docs/) · [Examples](https://avytheone.github.io/foldy/docs/examples/) · [API](https://avytheone.github.io/foldy/docs/api/) · [На русском](README.ru.md)

**Typed data frames for [Effect](https://effect.website/) and TypeScript.** Build a query over arrays, streams or files. Track its row type, errors and required services as you go. Choose an executor with a Layer when you run it.

## Try it at a record shop

Side B closes in five minutes. Which albums have fewer than three copies left?

```ts
import { Effect } from "effect"
import { Frame, Rows } from "@foldy/frame"

const shelf = Frame.fromRows([
  { title: "Orbit", copies: 2 },
  { title: "Dunes", copies: 6 },
  { title: "Relay", copies: 1 },
  { title: "Mono", copies: 3 },
])

const query = shelf.pipe(
  Rows.where($ => $.copies.lt(3)),
  Rows.orderBy($ => [$.copies.asc(), $.title.asc()]),
)

const program = Frame.collect(query).pipe(Effect.provide(Frame.local))
console.table(await Effect.runPromise(program))
```

| title | copies |
| --- | ---: |
| Relay | 1 |
| Orbit | 2 |

[Try changing the cutoff](https://avytheone.github.io/foldy/docs/start/) in the browser. Then [price the order](https://avytheone.github.io/foldy/docs/order/), [catch a duplicate quote](https://avytheone.github.io/foldy/docs/combine/) and [check the delivery](https://avytheone.github.io/foldy/docs/examples/frame/delivery/).

## Run locally

We’ll publish Foldy’s packages under [`@foldy` on npm](https://www.npmjs.com/org/foldy). The package named `foldy` belongs to a different project.

Until the first release, run the examples from this repository. Install Git and [Bun](https://bun.sh/), then run these commands in a terminal. Bun links `@foldy/frame` and the other packages locally.

```sh
git clone https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/frame/examples/shelf.ts
bun packages/frame/examples/restock.ts
```

The second program orders nine records for $116. You can also save the snippet above as `shop.ts` in the repository root and run `bun shop.ts`.

## Pick a package

| Package | What it does | Start here |
| --- | --- | --- |
| [`@foldy/frame`](packages/frame/) | Query, join, aggregate and stream rows. Includes `Frame.local`. | [First query](https://avytheone.github.io/foldy/docs/start/) |
| [`@foldy/io`](packages/io/) | Read and write CSV and JSON Lines with Effect Schema. | [From bytes to rows](https://avytheone.github.io/foldy/docs/io/) |
| [`@foldy/polars`](packages/polars/) | Run supported queries on local Parquet files with Polars. | [Supported operations](https://avytheone.github.io/foldy/docs/polars/) |
| [`@foldy/stats`](packages/stats/) | Distributions, tests, correlations, regression, bootstrap and PCA. | [The listening booth](https://avytheone.github.io/foldy/docs/stats/) |

## Already using Effect?

- [Wire the layers](https://avytheone.github.io/foldy/docs/layers/). A plan carries its source requirements. `Frame.check` needs only an executor.
- [Choose how to consume results](https://avytheone.github.io/foldy/docs/results/). See what happens when a stream fails after two valid rows.
- [Share a snapshot](https://avytheone.github.io/foldy/docs/execution/) when a list and its total must agree.
- [Write an adapter](https://avytheone.github.io/foldy/docs/adapters/) for a data source, sink or execution engine.

[Contributing](CONTRIBUTING.md) · [Building the docs](packages/www/) · [MIT License](LICENSE)
