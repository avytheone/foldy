# Selection.takeAt

`@foldy/frame/selection` · function

Capture a list of positions, then choose the fields to read. Repeated and negative positions work as in `Frame.takeAt`.

```ts
import { Selection } from "@foldy/frame/selection"
```

```text
Selection.takeAt([-1, 0]).select(x)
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
const plan = data.pipe(Frame.select(Selection.takeAt([-1, 0]).select(x)))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"x":3},{"x":1}]
```

## Behavior

Pass the selection to `Frame.select` to apply it to a compatible frame. A field list must be a fixed nonempty tuple. Repeating the same field selects it once. A predicate paired with exactly one field is also a target for `Frame.update`. A positional selection is read-only.

Positions are copied at construction. An out-of-range position fails during execution, even on empty input. An empty request is valid.

## TypeScript

```ts
(positions: ReadonlyArray<number>): PositionSelection
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

- [Which price tags need changing?](/foldy/docs/examples/frame/optics.md)

[`Frame.takeAt`](/foldy/docs/reference/frame/Frame.takeAt.md) · [`Selection.slice`](/foldy/docs/reference/frame/selection/Selection.slice.md) · [`PositionSelection`](/foldy/docs/reference/frame/selection/PositionSelection.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L61)
