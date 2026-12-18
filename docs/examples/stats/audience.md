# What happened on launch night?

Pearson’s r for plays and sales drops from 0.87 to 0.16 when the shop sells out. Compare the rank correlations on both samples.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/audience.ts
```

When copying this program, include these files in the same folder.

- [pilot.ts](/foldy/docs/examples/stats/pilot.md)

[stats/examples/audience.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/audience.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { pilot, regular } from "./pilot.ts"

// Report the launch separately because available stock capped sales at four.
export const audience = (includeLaunch: boolean) => Frame.withMaterialized(
  includeLaunch ? pilot : regular,
  snapshot => Effect.gen(function*() {
    const compare = (method: "pearson" | "spearman" | "kendall") =>
      Stats.correlation(snapshot, { x: $ => $.plays, y: $ => $.booth, method })
    const pearson = yield* compare("pearson")
    const spearman = yield* compare("spearman")
    const kendall = yield* compare("kendall")
    const matrix = yield* Stats.correlationMatrix(snapshot, {
      columns: $ => ({ visitors: $.visitors, plays: $.plays, sales: $.booth }),
    })
    return {
      n: pearson.n,
      r: pearson.coefficient, rho: spearman.coefficient, tau: kendall.coefficient,
      matrix: matrix.values,
    }
  }),
)

if (import.meta.main) {
  const reports = Effect.all({ regular: audience(false), all: audience(true) })
  console.log(await Effect.runPromise(reports.pipe(Effect.provide(Frame.local))))
}
```

Correlation tells you how two measurements tend to move together. Record both on the same objects, then look at the pairs. A strong relationship can flag a useful clue. A third factor could still explain both changes.

[Plays and sales](/foldy/docs/correlation.md)

## API in this code

[`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md) · [`Stats.correlationMatrix`](/foldy/docs/reference/stats/Stats.correlationMatrix.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
