# Frame.local

`@foldy/frame` · value

A ready-made layer providing `Frame.Executor` for array, Effect and Stream sources. No driver setup is needed.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.collect(plan).pipe(Effect.provide(Frame.local))
```

## TypeScript

```ts
Layer.Layer<Executor, never, never>
```

### Other import paths

- `import type { local } from "@foldy/frame/adapter"` · `typeof local`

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

The layer supports row streaming, snapshots, exact arithmetic and quantiles. Source and sink services must be provided separately. The local executor rejects an external Parquet scan or a native write. For CSV or JSON Lines use sources and sinks from `@foldy/io`.

## See also

- [Services and layers](/foldy/docs/layers.md)

- [Which records are running low?](/foldy/docs/examples/frame/shelf.md)
- [Can every SKU identify a row?](/foldy/docs/examples/quality/profile.md)
- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)

[`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Polars.layerReadOnly`](/foldy/docs/reference/polars/Polars.layerReadOnly.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/local.ts#L6)
