# `@foldy/frame`

[Guide](https://avytheone.github.io/foldy/docs/start/) · [Thinking in frames](https://avytheone.github.io/foldy/docs/thinking-in-frames/) · [API](https://avytheone.github.io/foldy/docs/reference/#frame) · [Examples](https://avytheone.github.io/foldy/docs/examples/) · [На русском](README.ru.md)

Build a typed table query and decide when to run it. A `Frame<Row, E, R>` keeps the result row, possible source errors and required services in its type.

## Start with a question

Which title should the shop restock first?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const shelf = Frame.fromRows([
  { title: "Orbit", copies: 2 },
  { title: "Relay", copies: 1 },
])

const first = shelf.pipe(
  Frame.orderBy($ => [$.copies.asc(), $.title.asc()]),
  Frame.preview({ rows: 1 }),
)
console.log(await Effect.runPromise(first.pipe(Effect.provide(Frame.local))))
```

Relay comes first. The same query can start with `Frame.fromEffect` or `Frame.fromStream`. Pass a row schema to decode untrusted input.

Use [field optics](https://avytheone.github.io/foldy/docs/optics/) to share a column between queries and records. Import `{ Selection }` from `@foldy/frame/selection` to define rules separately. Apply `Selection.withOptics` to an Effect struct, then pick a field with `Offer.optic($ => $.price)`. [Read prices and update matching offers](https://avytheone.github.io/foldy/docs/examples/frame/optics/).

## Choose a result

- `Frame.collect` returns every row. `maxRows` fails if the answer exceeds the limit. [Preview or collect](https://avytheone.github.io/foldy/docs/results/).
- `Frame.stream` emits rows. Use `Frame.run` to send them to an Effect sink. [Write CSV or JSONL](https://avytheone.github.io/foldy/docs/destinations/).
- `Frame.write` asks the executor for a native export. [Write Parquet](https://avytheone.github.io/foldy/docs/polars/).
- `Frame.withMaterialized` shares the same read between queries. [Compare two runs](https://avytheone.github.io/foldy/docs/execution/).
- [Effect Atom and Reactivity](https://avytheone.github.io/foldy/docs/reactivity/) refresh a query when inputs change or a write succeeds.

[live-stock.ts](https://avytheone.github.io/foldy/docs/examples/frame/live-stock/) · [Layers](https://avytheone.github.io/foldy/docs/layers/) · [`@foldy/frame/adapter`](https://avytheone.github.io/foldy/docs/adapters/)

## Run from source

All Foldy libraries share one version. We use `0.0.*` for local builds. The first npm release will be `0.1.0`.

[Set up the workspace](https://avytheone.github.io/foldy/docs/start/) and run this command from its root.

```sh
bun packages/frame/examples/shelf.ts
```

[Foldy on GitHub](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
