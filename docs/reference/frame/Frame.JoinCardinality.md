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

[Set up the workspace](/foldy/docs/start.md). Save as `main.ts` at the root and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const left = Frame.fromRows([{ id: 1 }, { id: 2 }])
const right = Frame.fromRows([{ id: 1, city: "Lima" }])
const cardinality: Frame.JoinCardinality = "many-to-one"
const plan = left.pipe(Frame.join(right, {
  on: ["id"], how: "left", cardinality,
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows))
```

Expected output

```json
[{"id":1,"city":"Lima"},{"id":2,"city":null}]
```

## Behavior

Read the names left to right. `"one-to-many"` requires unique keys on the left. `"many-to-one"` requires them on the right. `"one-to-one"` checks both and `"many-to-many"` permits repeats on both. Rows with any missing key component do not match or count toward uniqueness.

## See also

- [Join two tables without multiplying rows](/foldy/docs/join-tables.md)

[`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L20)
