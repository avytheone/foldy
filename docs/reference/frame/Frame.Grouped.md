# Frame.Grouped

`@foldy/frame` · type

The intermediate type between grouping and summarizing. `A` is the original row, `K` the inferred group key object, `E` and `R` the source requirements for errors and services.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Grouped`

## TypeScript

```ts
type Grouped<A extends object, K extends object, E = never, R = never> = Query<A, K, E, R>;
```

### Other import paths

- `import type { Grouped } from "@foldy/frame/adapter"` · `Grouped`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Row = { site: string }
const source = Frame.fromRows([{ site: "A" }, { site: "A" }])
const grouped: Frame.Grouped<Row, { site: string }> =
  Frame.groupBy(source, $ => ({ site: $.site }))
const plan = grouped.pipe(Frame.summarize(() => ({ n: Frame.count() })))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"site":"A","n":2}]
```

## Behavior

Use a summary before collecting, filtering or ordering the result. A grouped query is still a plan. It does not expose a JavaScript collection per key.

`Frame.Row`, `Frame.Error` and `Frame.Services` all yield `never` for this intermediate type. `Frame.summarize` returns a frame with the new row shape and the original `E` and `R`.

## See also

- [What does one row represent?](/foldy/docs/query-shape.md)

[`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Row`](/foldy/docs/reference/frame/Frame.Row.md) · [`Frame.Error`](/foldy/docs/reference/frame/Frame.Error.md) · [`Frame.Services`](/foldy/docs/reference/frame/Frame.Services.md) · [`Query`](/foldy/docs/reference/frame/adapter/Query.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L28)
