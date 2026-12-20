# Frame.fromRows

`@foldy/frame` · function

Build a lazy frame from an array. Pass a row schema to decode the array on each read.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.fromRows(rows)
Frame.fromRows(encoded, { schema: Row })
```

Result `Frame<A>  |  Frame<A, Schema.SchemaError, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ n: Schema.NumberFromString })
const plan = Frame.fromRows([{ n: "4" }], { schema: Row })

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"n":4}]
```

## Which row type?

Use the first overload for typed objects. TypeScript infers `A` from the array, including unions of different shapes. Nothing validates the rows. For an empty list, specify the row type explicitly, e.g. `Frame.fromRows<{ id: number }>([])`. Scalar observations have their own constructor, `Frame.fromValues`.

With a schema, `I` is the encoded input row and `A` the decoded output. `NoInfer<I>` makes the codec determine the expected input. The array must already have the encoded shape at compile time. For a completely unknown payload use `Frame.fromEffect` with a schema.

## Behavior

An empty input produces no rows. Without a decoder, nulls, undefined cells and absent properties are preserved. The local executor holds a reference to the original array. Mutations can affect future reads. Keep inputs immutable. A runtime schema also tells a left join which columns to fill when the array is empty.

## Limits and failures

A codec decides which missing values are legal. Decoding the entire array can fail with `SchemaError` even if a later preview requests one row. Provide the decoder’s `R` when reading. Use `Frame.local` for this source. Polars requires a supported external scan.

## TypeScript

Overload 1

```ts
<A extends object>(rows: ReadonlyArray<A>): Frame<A>
```

Overload 2

```ts
<A extends object, R = never, I = A>(rows: ReadonlyArray<NoInfer<I>>, options: { readonly schema: Schema.ConstraintCodec<A, I, R, unknown>; }): Frame<A, Schema.SchemaError, R>
```

### Other import paths

- `import type { fromRows } from "@foldy/frame/adapter"` · `typeof fromRows`

## See also

- [Rows, columns and schemas](/foldy/docs/rows-and-schemas.md)

- [Which records are running low?](/foldy/docs/examples/frame/shelf.md)
- [Can every SKU identify a row?](/foldy/docs/examples/quality/profile.md)
- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)

[`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.fromStream`](/foldy/docs/reference/frame/Frame.fromStream.md) · [`Frame.Row`](/foldy/docs/reference/frame/Frame.Row.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/source.ts#L13)
