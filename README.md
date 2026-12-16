# <img src="packages/www/public/mark.svg" width="32" height="32" alt="" /> Foldy

[Documentation](https://avytheone.github.io/foldy/docs/) · [Examples](https://avytheone.github.io/foldy/docs/examples/) · [API](https://avytheone.github.io/foldy/docs/api/) · [llms.txt](https://avytheone.github.io/foldy/llms.txt) · [На русском](README.ru.md)

**Foldy — effective data science.** An open ecosystem for data engineering, scientific computing, and decision making. Built on [Effect](https://effect.website/), designed for humans and AI agents.

**Typed. Composable. Reproducible. Reactive.**

## What should we expect from 30 visitors?

History includes both traffic and sales. The next shift needs only traffic. TypeScript checks the fields available at each step and tracks the source’s errors and required services.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

class Sales extends Stats.Ols("example/Sales", {
  version: 1, as: "expected",
  requires: { visitors: Schema.Number },
  trainOnly: { sold: Schema.Number },
  predictors: $ => ({ traffic: $.visitors }),
  response: $ => $.sold,
}) {}

const history = Frame.fromRows([
  { visitors: 20, sold: 5 }, { visitors: 30, sold: 9 }, { visitors: 40, sold: 10 },
])
const next = Frame.fromRows([{ visitors: 30 }])

const forecast = Effect.gen(function*() {
  const model = yield* Sales.fit(history)
  return yield* Frame.collect(model.predict(next))
})
console.table(await Effect.runPromise(forecast.pipe(Effect.provide(Frame.local))))
```

You get one row, `{ visitors: 30, expected: 8 }`. The plan stays lazy until `Frame.collect`. For an application, supply a model through `Sales.Current` and call `yield* Sales.predict(next)`. [Save a fit](https://avytheone.github.io/foldy/docs/models/) or [change its inputs with Effect Atom](https://avytheone.github.io/foldy/docs/reactivity/).

## Run locally

We’ll publish Foldy’s packages under [`@foldy` on npm](https://www.npmjs.com/org/foldy). The package named `foldy` belongs to a different project.

Until the first release, run the examples from this repository. Install Git and [Bun](https://bun.sh/), then run these commands in a terminal. Bun links `@foldy/frame` and the other packages locally.

```sh
git clone https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/stats/examples/sales.ts
bun packages/stats/examples/what-if.ts
```

Save the snippet above as `forecast.ts` at the repository root and run `bun forecast.ts`.

## Pick a package

| Package | What it does | Start here |
| --- | --- | --- |
| [`@foldy/frame`](packages/frame/) | Query, join, aggregate and stream rows. Includes `Frame.local`. | [First query](https://avytheone.github.io/foldy/docs/start/) |
| [`@foldy/io`](packages/io/) | Read and write CSV and JSON Lines with Effect Schema. | [From bytes to rows](https://avytheone.github.io/foldy/docs/io/) |
| [`@foldy/polars`](packages/polars/) | Run supported queries on local Parquet files with Polars. | [Supported operations](https://avytheone.github.io/foldy/docs/polars/) |
| [`@foldy/stats`](packages/stats/) | Distributions, tests, correlations, regression, bootstrap and PCA. | [Fit a model](https://avytheone.github.io/foldy/docs/models/) |

## Already using Effect?

- [Wire the layers](https://avytheone.github.io/foldy/docs/layers/). A plan carries its source requirements. `Frame.check` needs only an executor.
- [Choose how to consume results](https://avytheone.github.io/foldy/docs/results/). See what happens when a stream fails after two valid rows.
- [Share a snapshot](https://avytheone.github.io/foldy/docs/execution/) when a list and its total must agree.
- [Write an adapter](https://avytheone.github.io/foldy/docs/adapters/) for a data source, sink or execution engine.

## Learn at a record shop

Follow Side B as you [check the shelves](https://avytheone.github.io/foldy/docs/start/), [price a restock](https://avytheone.github.io/foldy/docs/order/) and [evaluate an experiment](https://avytheone.github.io/foldy/docs/stats/).

[Contributing](CONTRIBUTING.md) · [Building the docs](packages/www/) · [MIT License](LICENSE)
