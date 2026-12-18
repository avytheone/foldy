# Find the most influential shift

Launch night has the largest Cook’s distance. Look at the twelve ordinary weeks separately to check whether forecast errors persist.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/weekly-errors.ts
```

When copying this program, include these files in the same folder.

- [pilot.ts](/foldy/docs/examples/stats/pilot.md)

[stats/examples/weekly-errors.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/weekly-errors.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { pilot, regular } from "./pilot.ts"

// The launch is a different selling condition. Use the full fit to measure
// its influence, then look for serial structure on ordinary weeks alone.
export const errors = Effect.gen(function*() {
  const { diagnostics } = yield* pilot.pipe(Stats.olsInfluence({
    key: $ => $.week, response: $ => $.booth, predictors: $ => ({ visitors: $.visitors }),
  }))
  const mostInfluential = yield* diagnostics.pipe(
    Frame.orderBy($ => [$.cooksDistance.desc()]),
    Frame.limit(1),
    Frame.collect,
  )
  const { diagnostics: weekly } = yield* regular.pipe(Stats.olsInfluence({
    key: $ => $.week, response: $ => $.booth, predictors: $ => ({ visitors: $.visitors }),
  }))
  const serial = yield* Stats.autocorrelation(weekly, { time: $ => $.key, value: $ => $.residual, lags: 3 })
  return { mostInfluential: mostInfluential[0], lags: serial.lags }
})

if (import.meta.main) console.log(await Effect.runPromise(errors.pipe(Effect.provide(Frame.local))))
```

Model diagnostics help you find where a prediction goes wrong. A residual is the observed result minus the fitted value. An influential observation is one that can change the fit substantially. Inspect its source before deciding what to do with it.

[Which week moved the line?](/foldy/docs/diagnostics.md)

## API in this code

[`Stats.olsInfluence`](/foldy/docs/reference/stats/Stats.olsInfluence.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.desc`](/foldy/docs/reference/frame/expr.desc.md) · [`Frame.limit`](/foldy/docs/reference/frame/Frame.limit.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Stats.autocorrelation`](/foldy/docs/reference/stats/Stats.autocorrelation.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
