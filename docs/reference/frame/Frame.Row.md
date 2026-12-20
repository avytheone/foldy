# Frame.Row

`@foldy/frame` · type

Extract the output object type of a frame, including optional and nullable properties. Apply it to `typeof plan` after the step whose result you need.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Row`

## TypeScript

```ts
type Row<T> = T extends Frame<infer A, unknown, unknown> ? A : never;
```

### Other import paths

- `import type { Row } from "@foldy/frame/adapter"` · `Row`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source: Frame<{ n: number }> = Frame.fromRows([{ n: 2 }])
const plan = source.pipe(Frame.select($ => ({ twice: $.n.mul(2) })))
type Result = Frame.Row<typeof plan>
const expected: Result = { twice: 4 }

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"twice":4}]
```

## Behavior

This is a type-only operation. No row is read. A grouped query still needs `Frame.summarize` before it has a frame result. For a non-frame argument the conditional type yields `never`.

## See also

- [Follow the type through a query](/foldy/docs/type-inference.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)

[`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.Error`](/foldy/docs/reference/frame/Frame.Error.md) · [`Frame.Services`](/foldy/docs/reference/frame/Frame.Services.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L19)
