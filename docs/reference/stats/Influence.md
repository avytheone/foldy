# Influence

`@foldy/stats` · type

Residual equals observed minus fitted. Leverage describes the position in predictor space. The internally studentized residual, leave-one-out `pressResidual` and Cook’s distance can be null when leverage approaches one. Zero residual variance also makes studentization and Cook’s distance undefined.

```ts
import type { Influence } from "@foldy/stats"
```

## TypeScript

```ts
interface Influence<Id extends Category> {
    readonly key: Id;
    readonly fitted: number;
    readonly residual: number;
    readonly leverage: number;
    readonly studentized: number | null;
    readonly pressResidual: number | null;
    readonly cooksDistance: number | null;
}
```

- [`Influence.key`](/foldy/docs/reference/stats/Influence/#member-key) — ID of a complete observation. It must be unique among the retained rows.
- [`Influence.fitted`](/foldy/docs/reference/stats/Influence/#member-fitted) — Fitted response using all the complete training observations, including this one.
- [`Influence.residual`](/foldy/docs/reference/stats/Influence/#member-residual) — Observed response minus `fitted`. A positive residual means an underestimate.
- [`Influence.leverage`](/foldy/docs/reference/stats/Influence/#member-leverage) — Diagonal of the hat matrix, between 0 and 1. High values indicate an unusual predictor combination.
- [`Influence.studentized`](/foldy/docs/reference/stats/Influence/#member-studentized) — Internally studentized residual, using the full fit’s residual scale and `√(1 − leverage)`. `null` for zero scale or leverage too close to 1.
- [`Influence.pressResidual`](/foldy/docs/reference/stats/Influence/#member-pressResidual) — Leave-one-out error, `residual / (1 − leverage)`. Unavailable near unit leverage. Compare to the in-sample error to see how much the row affects its own prediction.
- [`Influence.cooksDistance`](/foldy/docs/reference/stats/Influence/#member-cooksDistance) — Joint influence on the fitted values, combining residual and leverage. `null` when studentization is unavailable. Investigate high values before excluding a row.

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

[`Stats.olsInfluence`](/foldy/docs/reference/stats/Stats.olsInfluence.md) · [`OlsInfluence`](/foldy/docs/reference/stats/OlsInfluence.md) · [`Category`](/foldy/docs/reference/stats/Category.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/influence.ts#L16)
