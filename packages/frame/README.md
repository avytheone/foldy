# `@foldy/frame`

Build a typed table query in TypeScript. Reuse it with rows, an Effect or a stream. Choose the executor when you need the result. A `Frame<Row, E, R>` carries the columns you can read, possible source errors and required services.

[First query](https://avytheone.github.io/foldy/docs/start/) · [Thinking in frames](https://avytheone.github.io/foldy/docs/thinking-in-frames/) · [Examples](https://avytheone.github.io/foldy/docs/examples/?pkg=frame&format=repo) · [API](https://avytheone.github.io/foldy/docs/reference/#frame) · [npm](https://www.npmjs.com/package/@foldy/frame) · [На русском](README.ru.md)

**Experimental public preview. Breaking changes are possible before 1.0.** [Release notes](https://github.com/avytheone/foldy/blob/v0.1.0/releases/0.1.0.md)

## Install

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0
```

Use the same version for all Foldy packages in a project.

Save the program below as `main.ts` in an ESM project and run `node main.ts` on Node.js 24 or `bun main.ts`.

## Keep the unpriced line

A supplier quotes a price for just one of the two titles in your order. A left join keeps both. The `many-to-one` constraint allows repeated titles in the order and rejects duplicate titles in the price list, even at the same price.

![Orbit costs 2 × 1,400 cents. Relay has no quote, so its total is null.](docs/example.svg)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const order = Frame.fromRows([
  { title: "Orbit", copies: 2 },
  { title: "Relay", copies: 1 },
])
const prices = Frame.fromRows([{ title: "Orbit", cents: 1400 }])

const bill = order.pipe(
  Frame.join(prices, {
    on: ["title"], how: "left", cardinality: "many-to-one",
  }),
  Frame.select($ => ({
    title: $.title, copies: $.copies, cents: $.cents,
    total: $.copies.mul($.cents),
  })),
  Frame.orderBy($ => [$.title.asc()]),
)

type Line = Frame.Row<typeof bill>
const read = Frame.collect(bill).pipe(Effect.provide(Frame.local))
const lines: readonly Line[] = await Effect.runPromise(read)
console.log(JSON.stringify(lines))
```

```json
[
  {"title":"Orbit","copies":2,"cents":1400,"total":2800},
  {"title":"Relay","copies":1,"cents":null,"total":null}
]
```

**An unknown price stays unknown.** TypeScript infers `total: number | null`. To see the uniqueness check, add a second Orbit quote to `prices`. [`Frame.join`](https://avytheone.github.io/foldy/docs/reference/frame/Frame.join/) then fails at execution with `DataViolation` and the rule `duplicate-join-key`. [Try all three price lists](https://avytheone.github.io/foldy/docs/examples/frame/join/).

[Prepare values](https://avytheone.github.io/foldy/docs/expressions/) with `Text.trim`, `Text.upper`, `Text.lower` and `Num.abs`. The [timestamp example](https://avytheone.github.io/foldy/docs/examples/frame/preparation/) keeps the source text and assigns each instant to its Moscow day.

## Choose a result

| Need | Operation |
| --- | --- |
| Up to the first ten rows | [`Frame.preview({ rows: 10 })`](https://avytheone.github.io/foldy/docs/reference/frame/Frame.preview/) |
| All rows, with a hard limit | [`Frame.collect({ maxRows: 10 })`](https://avytheone.github.io/foldy/docs/reference/frame/Frame.collect/) fails on the eleventh row. |
| Rows as they become available | [`Frame.stream`](https://avytheone.github.io/foldy/docs/reference/frame/Frame.stream/). A sort can still buffer the input. |
| Two reports from one read | [`Frame.withMaterialized`](https://avytheone.github.io/foldy/docs/reference/frame/Frame.withMaterialized/) shares a snapshot within a callback. |

[Group and summarize](https://avytheone.github.io/foldy/docs/group-report/) · [Offsets, row numbers and filling gaps](https://avytheone.github.io/foldy/docs/window/) · [Field optics](https://avytheone.github.io/foldy/docs/optics/) · [Reactive reports](https://avytheone.github.io/foldy/docs/reactivity/) · [Custom executors](https://avytheone.github.io/foldy/docs/adapters/)

## Run from source

[Clone the repository](https://avytheone.github.io/foldy/docs/start/) and run `bun install --frozen-lockfile` at its root.

Compare price lists and [find sales with or without matches](https://avytheone.github.io/foldy/docs/join-tables/). Both `semi` and `anti` preserve the left fields and order. Then [reconcile both sides](https://avytheone.github.io/foldy/docs/outer-reconciliation/) and [fill gaps in an ordered window](https://avytheone.github.io/foldy/docs/window/).

```sh
bun packages/frame/examples/join.ts
bun packages/frame/examples/filter-joins.ts
bun packages/frame/examples/outer-reconciliation.ts
bun packages/frame/examples/ordered-window.ts
```

[Foldy](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
