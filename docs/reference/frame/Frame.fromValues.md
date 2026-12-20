# Frame.fromValues

`@foldy/frame` · function

Wrap an array of scalar observations as a lazy series. For a local quantile supply numbers or null. No decoding takes place.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.fromValues([2, null, 8])
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data: Frame.Series<number | null> = Frame.fromValues([0, null, 4])
const options = { method: "linear", empty: "null" } satisfies Frame.QuantileOptions
const median = data.pipe(Frame.quantile(0.5, options))
console.log(JSON.stringify(
  await Effect.runPromise(median.pipe(Effect.provide(Frame.local))),
))
```

Expected output

```json
2
```

## Behavior

Keep the array immutable. Reading the series needs `Frame.local`. An empty numeric series still returns a nullable quantile.

## TypeScript

```ts
<A>(values: ReadonlyArray<A>): Series<A>
```

### Other import paths

- `import type { fromValues } from "@foldy/frame/adapter"` · `typeof fromValues`

## See also

- [Groups and quantiles](/foldy/docs/aggregation.md)

- [How long do deliveries take?](/foldy/docs/examples/frame/quantile.md)

[`Frame.Series`](/foldy/docs/reference/frame/Frame.Series-type.md) · [`Frame.series`](/foldy/docs/reference/frame/Frame.series.md) · [`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/series.ts#L28)
