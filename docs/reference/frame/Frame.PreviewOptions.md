# Frame.PreviewOptions

`@foldy/frame` · type

Set the length of the requested prefix for a preview.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.PreviewOptions`

## TypeScript

```ts
interface PreviewOptions {
    readonly rows: number;
}
```

- [`Frame.PreviewOptions.rows`](/foldy/docs/reference/frame/Frame.PreviewOptions/#member-rows) — Maximum prefix length, a nonnegative safe integer. Shorter inputs are returned in full.

### Other import paths

- `import type { PreviewOptions } from "@foldy/frame/adapter"` · `PreviewOptions`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ n: 1 }, { n: 2 }])
const options: Frame.PreviewOptions = { rows: 1 }
const read = data.pipe(Frame.preview(options), Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"n":1}]
```

## Behavior

`rows` is a required nonnegative safe integer. Invalid bounds give `Frame.InvalidPlan`. Zero or an empty result gives an empty array. A shorter result is returned as is, including missing cells.

## See also

- [Streams and snapshots](/foldy/docs/streams-and-snapshots.md)

[`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.CollectOptions`](/foldy/docs/reference/frame/Frame.CollectOptions.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L14)
