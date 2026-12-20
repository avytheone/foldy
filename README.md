# <img src="packages/www/public/mark.svg" width="32" height="32" alt="" /> Foldy — effective data science.

Foldy is a set of TypeScript libraries built on [Effect](https://effect.website/). Write typed queries over CSV and Parquet, test hypotheses and forecast demand.

[Website](https://avytheone.github.io/foldy/) · [Quick start](https://avytheone.github.io/foldy/docs/start/) · [Guides](https://avytheone.github.io/foldy/docs/guides/) · [API](https://avytheone.github.io/foldy/docs/reference/) · [Examples](https://avytheone.github.io/foldy/docs/examples/) · [На русском](README.ru.md)

> **Experimental public preview. Breaking changes are possible before 1.0.** [0.1.0 release notes](releases/0.1.0.md) · [CI](https://github.com/avytheone/foldy/actions/workflows/ci.yml)

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0
```

Save the query below as `main.ts` in an ESM project. Run it with `node main.ts` on Node.js 24 or `bun main.ts`.

<a href="https://avytheone.github.io/foldy/">
  <picture>
    <source media="(max-width: 760px)" srcset="packages/www/public/foldy-compact.png">
    <img alt="Explore four interactive examples. Query hourly visits, calculate a tail probability, fit a regression and forecast daily orders." src="packages/www/public/foldy-gallery.png">
  </picture>
</a>

## What counts as a slow request?

For each route, count requests and find the fraction that took over 200 ms. One request has no timing. Should it count as fast?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const requests = Frame.fromRows([
  { route: "/cart", ms: 175 },
  { route: "/cart", ms: 240 },
  { route: "/cart", ms: null },
  { route: "/pay", ms: 320 },
])

const report = requests.pipe(
  Frame.groupBy($ => ({ route: $.route })),
  Frame.summarize($ => ({
    requests: Frame.count(),
    slow: Frame.share($.ms.gt(200)),
  })),
  Frame.orderBy($ => [$.route.asc()]),
  Frame.collect,
  Effect.provide(Frame.local),
)

console.log(JSON.stringify(await Effect.runPromise(report)))
```

```json
[
  {"route":"/cart","requests":3,"slow":0.5},
  {"route":"/pay","requests":1,"slow":1}
]
```

**Three requests, two measurements.** [`Frame.count`](https://avytheone.github.io/foldy/docs/reference/frame/Frame.count/) counts all three cart requests. [`Frame.share`](https://avytheone.github.io/foldy/docs/reference/frame/Frame.share/) skips the unknown comparison. One of the two measured requests was slow.

TypeScript infers the columns after each step. [The plan](https://avytheone.github.io/foldy/docs/thinking-in-frames/) keeps source errors and service requirements in its type. Running the Effect executes the plan.

## Run locally

The command above installs [`@foldy/frame`](https://www.npmjs.com/package/@foldy/frame) and Effect. The unscoped `foldy` package belongs to another project. Use the same version for all Foldy packages in a project.

For the examples under `packages/`, use Git and [Bun](https://bun.sh/) to run the tagged source.

```sh
git clone --branch v0.1.0 --depth 1 https://github.com/avytheone/foldy.git
cd foldy
bun install --frozen-lockfile
bun packages/frame/examples/shelf.ts
```

Expect Relay (1), then Orbit (2).

## Choose a package

| Package | What you can do | Start here |
| --- | --- | --- |
| [`@foldy/frame`](packages/frame/) | Join tables, use windows, compare snapshots and stream results. | [Catch a duplicate key](https://avytheone.github.io/foldy/docs/join-tables/) |
| [`@foldy/io`](packages/io/) | Validate CSV or JSON Lines and declare Parquet scans and targets. | [Read a CSV file](https://avytheone.github.io/foldy/docs/csv/) |
| [`@foldy/polars`](packages/polars/) | Run supported queries and write Parquet natively. | [Check a migration](https://avytheone.github.io/foldy/docs/source-parity/) |
| [`@foldy/quality`](packages/quality/) | Measure missing values and repeats, then compare profiles. | [Set acceptance rules](https://avytheone.github.io/foldy/docs/quality/) |
| [`@foldy/stats`](packages/stats/) | Compare samples, quantify uncertainty and train reusable models. | [Fit and restore a model](https://avytheone.github.io/foldy/docs/fit-and-save/) |
| [`@foldy/forecast`](packages/forecast/) | Forecast a regular series and compare nine methods on the same dates. | [Evaluate a forecast](https://avytheone.github.io/foldy/docs/evaluate-forecast/) |

Use [Effect Atom](https://avytheone.github.io/foldy/docs/reactivity/) to refresh a report after a write or change predictions without refitting. Coming from pandas or Polars? [Compare the mental models](https://avytheone.github.io/foldy/docs/other-dataframes/).

<details>
<summary>Repository examples by task</summary>

### [`@foldy/frame`](packages/frame/)

- **Select and update** [shelf.ts](https://avytheone.github.io/foldy/docs/examples/frame/shelf/) · [catalog.ts](https://avytheone.github.io/foldy/docs/examples/frame/catalog/) · [preparation.ts](https://avytheone.github.io/foldy/docs/examples/frame/preparation/) · [indexing.ts](https://avytheone.github.io/foldy/docs/examples/frame/indexing/) · [optics.ts](https://avytheone.github.io/foldy/docs/examples/frame/optics/)
- **Join and compare** [join.ts](https://avytheone.github.io/foldy/docs/examples/frame/join/) · [restock.ts](https://avytheone.github.io/foldy/docs/examples/frame/restock/) · [concat.ts](https://avytheone.github.io/foldy/docs/examples/frame/concat/) · [delivery.ts](https://avytheone.github.io/foldy/docs/examples/frame/delivery/)
- **Find a match** [filter-joins.ts](https://avytheone.github.io/foldy/docs/examples/frame/filter-joins/) · [outer-reconciliation.ts](https://avytheone.github.io/foldy/docs/examples/frame/outer-reconciliation/) · [prices-at-sale.ts](https://avytheone.github.io/foldy/docs/examples/quality/prices-at-sale/)
- **Summarize and reshape** [groups.ts](https://avytheone.github.io/foldy/docs/examples/frame/groups/) · [quantile.ts](https://avytheone.github.io/foldy/docs/examples/frame/quantile/) · [window.ts](https://avytheone.github.io/foldy/docs/examples/frame/window/) · [ordered-window.ts](https://avytheone.github.io/foldy/docs/examples/frame/ordered-window/) · [pivot.ts](https://avytheone.github.io/foldy/docs/examples/frame/pivot/) · [royalties.ts](https://avytheone.github.io/foldy/docs/examples/frame/royalties/)
- **Run a plan** [stream.ts](https://avytheone.github.io/foldy/docs/examples/frame/stream/) · [snapshot.ts](https://avytheone.github.io/foldy/docs/examples/frame/snapshot/) · [layers.ts](https://avytheone.github.io/foldy/docs/examples/frame/layers/) · [live-stock.ts](https://avytheone.github.io/foldy/docs/examples/frame/live-stock/)
- **Extend the engine** [executors.ts](https://avytheone.github.io/foldy/docs/examples/frame/executors/) · [executor-errors.ts](https://avytheone.github.io/foldy/docs/examples/frame/executor-errors/)

### [`@foldy/io`](packages/io/)

- **Read and convert** [bytes.ts](https://avytheone.github.io/foldy/docs/examples/io/bytes/) · [jsonl-report.ts](https://avytheone.github.io/foldy/docs/examples/io/jsonl-report/) · [csv-report.ts](https://avytheone.github.io/foldy/docs/examples/io/csv-report/) · [convert.ts](https://avytheone.github.io/foldy/docs/examples/io/convert/)
- **Plan a scan** [parquet.ts](https://avytheone.github.io/foldy/docs/examples/io/parquet/)

### [`@foldy/polars`](packages/polars/)

- **Read and write** [parquet-report.ts](https://avytheone.github.io/foldy/docs/examples/polars/parquet-report/) · [write-parquet.ts](https://avytheone.github.io/foldy/docs/examples/polars/write-parquet/)

### [`@foldy/quality`](packages/quality/)

- **Check product codes** [profile.ts](https://avytheone.github.io/foldy/docs/examples/quality/profile/) · [catalog.ts](https://avytheone.github.io/foldy/docs/examples/quality/catalog/)

Run `bun packages/quality/examples/catalog.ts` from the repository root. [Cleaning the Side B catalog](https://avytheone.github.io/foldy/docs/catalog-quality/) reveals a collision between rows 1 and 2 and stops the load.

### [`@foldy/stats`](packages/stats/)

- **Describe a sample** [pilot.ts](https://avytheone.github.io/foldy/docs/examples/stats/pilot/) · [offer-prices.ts](https://avytheone.github.io/foldy/docs/examples/stats/offer-prices/) · [lead-times.ts](https://avytheone.github.io/foldy/docs/examples/stats/lead-times/)
- **Estimate risk** [stock-risk.ts](https://avytheone.github.io/foldy/docs/examples/stats/stock-risk/) · [listening-time.ts](https://avytheone.github.io/foldy/docs/examples/stats/listening-time/) · [weekly-interval.ts](https://avytheone.github.io/foldy/docs/examples/stats/weekly-interval/)
- **Test and compare** [paired-sales.ts](https://avytheone.github.io/foldy/docs/examples/stats/paired-sales/) · [playlists.ts](https://avytheone.github.io/foldy/docs/examples/stats/playlists/) · [invitations.ts](https://avytheone.github.io/foldy/docs/examples/stats/invitations/) · [audience.ts](https://avytheone.github.io/foldy/docs/examples/stats/audience/) · [source-parity.ts](https://avytheone.github.io/foldy/docs/examples/stats/source-parity/)

### Models

[sales.ts](https://avytheone.github.io/foldy/docs/examples/stats/sales/) · [holdout.ts](https://avytheone.github.io/foldy/docs/examples/stats/holdout/) · [forecast.ts](https://avytheone.github.io/foldy/docs/examples/stats/forecast/) · [traffic.ts](https://avytheone.github.io/foldy/docs/examples/stats/traffic/) · [count-forecast.ts](https://avytheone.github.io/foldy/docs/examples/stats/count-forecast/) · [booth-hours.ts](https://avytheone.github.io/foldy/docs/examples/stats/booth-hours/) · [release-profile.ts](https://avytheone.github.io/foldy/docs/examples/stats/release-profile/) · [weekly-errors.ts](https://avytheone.github.io/foldy/docs/examples/stats/weekly-errors/)

### [`@foldy/forecast`](packages/forecast/)

- **Seasonality** [relay.ts](https://avytheone.github.io/foldy/docs/examples/forecast/relay/) · [week-11.ts](https://avytheone.github.io/foldy/docs/examples/forecast/week-11/) · [components.ts](https://avytheone.github.io/foldy/docs/examples/forecast/components/)
- **Validation and planning** [changes.ts](https://avytheone.github.io/foldy/docs/examples/forecast/changes/) · [backtest.ts](https://avytheone.github.io/foldy/docs/examples/forecast/backtest/) · [next-week.ts](https://avytheone.github.io/foldy/docs/examples/forecast/next-week/)

### Effect

[Update a prediction](https://avytheone.github.io/foldy/docs/examples/stats/what-if/) · [Provide services](https://avytheone.github.io/foldy/docs/layers/) · [Handle errors](https://avytheone.github.io/foldy/docs/troubleshooting/)

</details>

## Learn at a record shop

[Side B](https://avytheone.github.io/foldy/docs/side-b/) is an interactive course about five decisions. Find the albums that are running low, decide whether to make room for a listening booth and plan next week’s order. Each lesson includes its own inputs and runnable program.

Coding agents can start with [llms.txt](https://avytheone.github.io/foldy/llms.txt), find a symbol in [the API index](https://avytheone.github.io/foldy/api/index.json) and read [signatures, imports and checked examples](https://avytheone.github.io/foldy/api/signatures.json).

[Contributing](CONTRIBUTING.md) · [Building the site](packages/www/) · [MIT License](LICENSE)
