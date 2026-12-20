# PositionSelection

`@foldy/frame/selection` · type

A position request waiting for field optics. Call `.select` and apply with `Frame.select`. Positions refer to the current input order.

```ts
import type { PositionSelection } from "@foldy/frame/selection"
```

## TypeScript

```ts
interface PositionSelection {
    readonly select: SelectFields<object, false>;
}
```

- [`PositionSelection.select`](/foldy/docs/reference/frame/selection/PositionSelection/#member-select) — Supply a fixed nonempty list of field optics to finish the selection. Use the result with `Frame.select`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection, type PositionSelection } from "@foldy/frame/selection"

const Row = Schema.Struct({ id: Schema.Number }).pipe(Selection.withOptics)
const id = Row.optic($ => $.id)
const input = Frame.fromRows([{ id: 1 }, { id: 2 }])
const pick = (rows: PositionSelection) =>
  input.pipe(Frame.select(rows.select(id)), Frame.collect)
const read = Effect.all([
  pick(Selection.slice(0, 1)), pick(Selection.takeAt([-1])),
]).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[[{"id":1}],[{"id":2}]]
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Selection.slice`](/foldy/docs/reference/frame/selection/Selection.slice.md) · [`Selection.takeAt`](/foldy/docs/reference/frame/selection/Selection.takeAt.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`SelectFields`](/foldy/docs/reference/frame/selection/SelectFields.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L35)
