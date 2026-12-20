# Selection.withOptics

`@foldy/frame/selection` · function

Return a new Effect struct with a typed `optic` lookup. The input schema keeps its original interface.

```ts
import { Selection } from "@foldy/frame/selection"
```

```text
const Row = Schema.Struct(fields).pipe(Selection.withOptics)
Row.optic("x")
Row.optic($ => $.x)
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
const condition = Selection.where(Row, $ => $.x.gt(1))
const plan = data.pipe(Frame.select(condition.select(x)))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"x":3}]
```

## Behavior

Pick one required scalar property of a decoded Effect struct. A nullable value is fine. An optional property, a nested object or a union of possible property names cannot identify one writable column. The schema describes types here. It does not decode or revalidate replacements.

The lookup callback receives field names for completion. There are no row values or expressions in that callback. Selecting a nonexistent key at runtime throws a synchronous `TypeError`.

## TypeScript

```ts
<C extends Schema.Struct.Fields>(schema: Schema.Struct<C>): WithOptics<C>
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

- [Which price tags need changing?](/foldy/docs/examples/frame/optics.md)
- [Analyze in-stock prices](/foldy/docs/examples/stats/offer-prices.md)
- [Stop the series at day 70](/foldy/docs/examples/forecast/week-11.md)

[`WithOptics`](/foldy/docs/reference/frame/selection/WithOptics.md) · [`Frame.field`](/foldy/docs/reference/frame/Frame.field.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L89)
