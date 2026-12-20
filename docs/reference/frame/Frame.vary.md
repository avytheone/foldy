# Frame.vary

`@foldy/frame` · function

Create a local scenario table by replacing one lens focus with each supplied value. Every replacement starts from the original record.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.vary(base, x.lens, [2, 4])
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x = Frame.field(Row, "x")
const plan = Frame.vary({ x: 1 }, x.lens, [2, 4])

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"x":2},{"x":4}]
```

## Behavior

The array is built immediately, in the supplied order, with repeats. An empty list yields no rows. The lens fixes the accepted type, including nullability. There is no decoder or service during construction. Read the resulting array plan with `Frame.local`.

## TypeScript

```ts
<S extends object, V>(base: S, lens: Optic.Lens<S, V>, values: ReadonlyArray<NoInfer<V>>): Frame<S>
```

### Other import paths

- `import type { vary } from "@foldy/frame/adapter"` · `typeof vary`

## See also

- [Field optics and selections](/foldy/docs/optics.md)

- [Which price tags need changing?](/foldy/docs/examples/frame/optics.md)

[`field.lens`](/foldy/docs/reference/frame/field.lens.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/source.ts#L28)
