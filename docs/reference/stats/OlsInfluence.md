# OlsInfluence

`@foldy/stats` · type

`fit` supports ordinary OLS operations. `diagnostics` is a local frame of retained observations keyed by the supplied identifier. It is independent of the training source after fitting.

```ts
import type { OlsInfluence } from "@foldy/stats"
```

## TypeScript

```ts
interface OlsInfluence<A extends object, K extends string, Id extends Category> {
    readonly fit: OlsFit<A, K>;
    readonly diagnostics: Frame<Influence<Id>>;
}
```

- [`OlsInfluence.fit`](/foldy/docs/reference/stats/OlsInfluence/#member-fit) — The OLS fit on the complete observations, shared by every diagnostic.
- [`OlsInfluence.diagnostics`](/foldy/docs/reference/stats/OlsInfluence/#member-diagnostics) — A local frame of `Influence` rows, keyed by the selected observation ID. Collect with `Frame.local`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type OlsInfluence, type InfluenceOptions, type Influence,
} from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const options: InfluenceOptions<Row, "size", number> = {
  key: $ => $.x, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = data.pipe(
  Stats.olsInfluence(options),
  Effect.provide(Frame.local),
)
const result: OlsInfluence<Row, "size", number> = await Effect.runPromise(read)
console.log(JSON.stringify(
  (await Effect.runPromise(Frame.collect(result.diagnostics).pipe(
    Effect.provide(Frame.local),
  ))).map((row: Influence<number>) => [row.key, Number(row.leverage.toFixed(1))])
))
```

Expected output

```json
[[1,0.7],[2,0.3],[3,0.3],[4,0.7]]
```

## See also

- [Which week moved the line?](/foldy/docs/diagnostics.md)

[`Stats.olsInfluence`](/foldy/docs/reference/stats/Stats.olsInfluence.md) · [`OlsFit`](/foldy/docs/reference/stats/OlsFit.md) · [`Influence`](/foldy/docs/reference/stats/Influence.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/influence.ts#L28)
