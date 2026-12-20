# Frame.takeAt

`@foldy/frame` · function

Request zero-based positions in any order. Repeated positions repeat rows. A negative position counts from the end.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.takeAt(plan, [-1, 0, -1])
plan.pipe(Frame.takeAt([-1, 0, -1]))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }])
const plan = data.pipe(Frame.takeAt([-1, 0, -1]))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }])
const plan = Frame.takeAt(data, [-1, 0, -1])

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"x":2},{"x":1},{"x":2}]
```

## Behavior

Positions are copied into the plan. Non-integers and unsafe integers cause `Frame.InvalidPlan`. Any missing position, including one requested from an empty table, gives `position-out-of-bounds`. An empty request produces no rows. The local and Polars executors retain all fields.

## TypeScript

Overload 1

```ts
(positions: ReadonlyArray<number>): SameRows
```

Overload 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, positions: ReadonlyArray<number>): Frame<A, E, R>
```

### Supporting types

```ts
type SameRows = <A extends object, E, R>(self: Frame<A, E, R>) => Frame<A, E, R>;
```

### Other import paths

- `import type { takeAt } from "@foldy/frame/adapter"` · `typeof takeAt`

## Troubleshooting

- [`position-out-of-bounds`](/foldy/docs/troubleshooting/#position-out-of-bounds) — A `Frame.takeAt` position falls outside the result. Check earlier filters and the count after sorting.

## See also

- [Rows and expressions](/foldy/docs/queries.md)

- [Find a requested title](/foldy/docs/examples/frame/indexing.md)

[`Frame.slice`](/foldy/docs/reference/frame/Frame.slice.md) · [`Frame.indexBy`](/foldy/docs/reference/frame/Frame.indexBy.md) · [`Selection.takeAt`](/foldy/docs/reference/frame/selection/Selection.takeAt.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L91)
