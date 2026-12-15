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
