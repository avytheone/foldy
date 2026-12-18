# Allow time for the next listener

Three fitted models put the 90th percentile close to 11 minutes. Compare the time estimates with the share of the mix each visitor heard.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/listening-time.ts
```

When copying this program, include these files in the same folder.

- [playlists.ts](/foldy/docs/examples/stats/playlists.md)

[stats/examples/listening-time.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/listening-time.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { sessions } from "./playlists.ts"

const staff = sessions.pipe(Frame.where($ => $.mix.eq("staff")))

export const timeReport = Frame.withMaterialized(staff, data => Effect.gen(function*() {
  const cases = yield* Effect.forEach(["gamma", "weibull", "logNormal"] as const, family => Effect.gen(function*() {
    const fit = yield* Stats.fitDistribution(data, { family, value: $ => $.minutes })
    return {
      family, aic: fit.aic, p90: yield* fit.distribution.quantile(0.9),
      longerThanTen: fit.distribution.survival(10),
    }
  }))

  // The mix runs for 15 minutes. Here every listener stopped before the end.
  const share = yield* Stats.fitDistribution(data, {
    family: "beta", value: $ => $.minutes.div(15),
  })
  return { cases, moreThanHalf: share.distribution.survival(0.5) }
}))

if (import.meta.main) {
  const report = await Effect.runPromise(timeReport.pipe(Effect.provide(Frame.local)))
  console.table(report.cases.map(({ family, aic, p90, longerThanTen }) => ({
    family, aic: aic.toFixed(2), p90: p90.toFixed(2), longerThanTen: longerThanTen.toFixed(3),
  })))
  console.log("Chance of hearing more than half of the mix", report.moreThanHalf.toFixed(3))
}
```

The right tail is the part beyond a threshold. If the threshold is fixed, ask what fraction goes over it. If you have an error budget instead, ask what threshold would contain the desired fraction. That second answer is a quantile.

[Demand and distributions](/foldy/docs/distributions.md)

## API in this code

[`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`law.survival`](/foldy/docs/reference/stats/law.survival.md) · [`expr.div`](/foldy/docs/reference/frame/expr.div.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
