# Frame.JoinCardinality

`@foldy/frame` · type

Declare the key multiplicity that a join must enforce. Choose explicitly for each join.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.JoinCardinality`

## TypeScript

```ts
type JoinCardinality = "one-to-one" | "one-to-many" | "many-to-one" | "many-to-many";
```

### Other import paths

- `import type { JoinCardinality } from "@foldy/frame/adapter"` · `JoinCardinality`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const left = Frame.fromRows([{ k: 1 }, { k: 1 }, { k: 2 }, { k: null }])
const right = Frame.fromRows([{ k: 1 }, { k: 1 }, { k: null }])
const cardinality: Frame.JoinCardinality = "many-to-many"
const read = Effect.gen(function*() {
  const kept = yield* left.pipe(Frame.join(right, { on: ["k"], how: "semi", cardinality }), Frame.collect)
  const missing = yield* Frame.collect(Frame.join(left, right, { on: ["k"], how: "anti", cardinality }))
  return { semi: kept.map(r => r.k), anti: missing.map(r => r.k) }
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))))
```

Expected output

```json
{"semi":[1,1],"anti":[2,null]}
```

## Behavior

All four join modes check the promised inputs, including unmatched keys. Read the names left to right. `"one-to-many"` requires unique keys on the left. `"many-to-one"` requires them on the right. `"one-to-one"` checks both and `"many-to-many"` permits repeats on both. Rows with any missing key component do not match or count toward uniqueness.

## See also

- [Join two tables without multiplying rows](/foldy/docs/join-tables.md)

[`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L20)
