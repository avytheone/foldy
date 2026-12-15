import { Effect } from "effect"
import { Frame, Rows } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { sessions } from "./playlists.ts"

const staff = sessions.pipe(Rows.where($ => $.mix.eq("staff")))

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
