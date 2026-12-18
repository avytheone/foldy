# Does the booth pay for itself?

The 95% interval for additional sales runs from 0.59 to 3.41. It excludes zero but includes the two copies the old shelf sold.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/paired-sales.ts
```

When copying this program, include these files in the same folder.

- [pilot.ts](/foldy/docs/examples/stats/pilot.md)

[stats/examples/paired-sales.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/paired-sales.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { pilot } from "./pilot.ts"

// The shelf displaced by the booth used to sell two copies per shift.
export const pairedSales = (target: number) => pilot.pipe(Stats.pairedTTest({
  x: $ => $.booth, y: $ => $.plain, nullValue: target,
}))

if (import.meta.main) {
  const report = Frame.withMaterialized(pilot, snapshot => Effect.all({
    improvement: Stats.pairedTTest(snapshot, { x: $ => $.booth, y: $ => $.plain }),
    breakEven: Stats.pairedTTest(snapshot, { x: $ => $.booth, y: $ => $.plain, nullValue: 2, alternative: "greater" }),
    signedRanks: Stats.wilcoxon(snapshot, { x: $ => $.booth, y: $ => $.plain }),
  }))
  const { improvement, breakEven, signedRanks } = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
  console.log({
    pairs: improvement.n, dropped: improvement.dropped, extraCopies: improvement.estimate,
    interval: improvement.confidenceInterval, pAgainstZero: improvement.pValue,
    pAboveTwo: breakEven.pValue, signedRankP: signedRanks.pValue,
  })
}
```

A paired t-test compares the average change with a target. Run both versions on the same inputs and keep the differences, one per independent pair. Decide how much improvement would justify the change before seeing the results.

[Is the gain large enough?](/foldy/docs/mean-tests.md)

## API in this code

[`Stats.pairedTTest`](/foldy/docs/reference/stats/Stats.pairedTTest.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Stats.wilcoxon`](/foldy/docs/reference/stats/Stats.wilcoxon.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
