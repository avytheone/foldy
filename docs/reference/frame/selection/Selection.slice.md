# Selection.slice

`@foldy/frame/selection` · function

Describe a range and then pick its fields. The start is included, the end is excluded and defaults to the end of the input.

```ts
import { Selection } from "@foldy/frame/selection"
```

```text
Selection.slice(1, 3).select(x)
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"

const Row = Schema.Struct({ x: Schema.Number }).pipe(Selection.withOptics)
const x = Row.optic($ => $.x)
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const plan = data.pipe(Frame.select(Selection.slice(1, 3).select(x)))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"x":3}]
```

## Behavior

Pass the selection to `Frame.select` to apply it to a compatible frame. A field list must be a fixed nonempty tuple. Repeating the same field selects it once. A predicate paired with exactly one field is also a target for `Frame.update`. A positional selection is read-only.

Negative offsets count from the end. Safe integer bounds outside the table are clipped when `Frame.slice` runs. An empty range yields no rows.

## TypeScript

```ts
(start: number, end?: number): PositionSelection
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Frame.slice`](/foldy/docs/reference/frame/Frame.slice.md) · [`PositionSelection`](/foldy/docs/reference/frame/selection/PositionSelection.md) · [`Selection.takeAt`](/foldy/docs/reference/frame/selection/Selection.takeAt.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L56)
