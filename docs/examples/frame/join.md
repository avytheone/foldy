# Catch a missing price

A left join exposes the missing quote. A duplicate quote fails with DataViolation before it can double the bill.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/join.ts
```

When copying this program, include these files in the same folder.

- [shelf.ts](/foldy/docs/examples/frame/shelf.md)

[frame/examples/join.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/join.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { lowStock } from "./shelf.ts"

const orbit = { title: "Orbit", cents: 1400 }
const relay = { title: "Relay", cents: 1200 }
export const quotes = {
  missing: [orbit],
  complete: [orbit, relay],
  duplicate: [orbit, relay, { ...relay, cents: 1250 }],
}

export function match(key: keyof typeof quotes, how: "left" | "inner") {
  return lowStock(3).pipe(
    Frame.join(Frame.fromRows(quotes[key]), { on: ["title"], how, cardinality: "many-to-one" }),
    Frame.collect,
    Effect.result,
  )
}

if (import.meta.main) {
  const results = Effect.all({
    audit: match("missing", "left"),
    pricedOnly: match("missing", "inner"),
    ready: match("complete", "left"),
    ambiguous: match("duplicate", "left"),
  })
  console.log(JSON.stringify(await Effect.runPromise(results.pipe(Effect.provide(Frame.local))), null, 2))
}
```

A join looks up related rows in another table by a shared key. Decide whether to keep records with no match. Check for duplicate keys too, since two matches can turn one input row into two.

[Join, concat and diff](/foldy/docs/combine.md)

## API in this code

[`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
