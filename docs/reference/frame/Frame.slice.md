# Frame.slice

`@foldy/frame` · function

Keep rows from `start` up to, but excluding, `end`. Offsets start at zero and negative bounds count from the end.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.slice(plan, 1, 3)
plan.pipe(Frame.slice(1, 3))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
const plan = Frame.slice(data, 1, 3)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
const plan = data.pipe(Frame.slice(1, 3))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"x":2},{"x":3}]
```

## Behavior

Omitting `end` takes the remainder. Bounds are clipped to the input. Reversed bounds or empty input give no rows. Use safe integers to avoid `Frame.InvalidPlan`. Negative bounds can require reading to the end. Local and Polars execution preserve row shape and missing cells.

## TypeScript

Overload 1

```ts
(start: number, end?: number): SameRows
```

Overload 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, start: number, end?: number): Frame<A, E, R>
```

### Supporting types

```ts
type SameRows = <A extends object, E, R>(self: Frame<A, E, R>) => Frame<A, E, R>;
```

### Other import paths

- `import type { slice } from "@foldy/frame/adapter"` · `typeof slice`

## See also

- [Rows and expressions](/foldy/docs/queries.md)

- [Find a requested title](/foldy/docs/examples/frame/indexing.md)

[`Frame.takeAt`](/foldy/docs/reference/frame/Frame.takeAt.md) · [`Frame.limit`](/foldy/docs/reference/frame/Frame.limit.md) · [`Selection.slice`](/foldy/docs/reference/frame/selection/Selection.slice.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L84)
