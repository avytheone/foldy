# Frame.concat

`@foldy/frame` · function

Append one or more compatible frames in argument order, keeping repeated rows. Pass all frames to one call.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.concat(a, b, c)
```

Result `Frame<RowA | RowB | RowC, EA | EB | EC, RA | RB | RC>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const a = Frame.fromRows([{ id: 1 }])
const b = Frame.fromRows([{ id: 2 }])
const plan = Frame.concat(a, b, a)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"id":1},{"id":2},{"id":1}]
```

## Behavior

The column names must agree, but their order may differ. There is no coercion or automatic fill. Normalize names and types with `Frame.select` first. The row type is a union. Each input contributes errors and services. Empty compatible inputs contribute no rows.

`Frame.check` can compare declared names. With unknown columns, mismatches can appear when reading, even at the end of a stream. Declare optional fields in the schema if an entire batch may omit one. Polars also requires compatible physical types.

## TypeScript

```ts
<const T extends NonEmpty<AnyFrame>>(...frames: T): Frame<Frame.Row<T[number]>, Frame.Error<T[number]>, Frame.Services<T[number]>>
```

### Supporting types

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type AnyFrame = Query<object, null, unknown, unknown>;
```

### Other import paths

- `import type { concat } from "@foldy/frame/adapter"` · `typeof concat`

## See also

- [Join, concat and diff](/foldy/docs/combine.md)

- [What did the count miss?](/foldy/docs/examples/frame/outer-reconciliation.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)
- [Reconcile a late upload](/foldy/docs/examples/frame/concat.md)

[`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.distinct`](/foldy/docs/reference/frame/Frame.distinct.md) · [`Frame.dropDuplicates`](/foldy/docs/reference/frame/Frame.dropDuplicates.md) · [`Query`](/foldy/docs/reference/frame/adapter/Query.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/combine.ts#L36)
