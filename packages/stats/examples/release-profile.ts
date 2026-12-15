import { Effect } from "effect"
import { Columns, Frame, Rows } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// Do in-store listening sessions and web orders move together across releases?
const releases = Frame.fromRows([
  { title: "Orbit", listens: 16, orders: 4 },
  { title: "Dunes", listens: 4, orders: 7 },
  { title: "Relay", listens: 21, orders: 3 },
  { title: "Mono", listens: 7, orders: 8 },
])

const report = Frame.withMaterialized(releases, snapshot => Effect.gen(function*() {
  const fit = yield* snapshot.pipe(Stats.pca({
    columns: $ => ({ listens: $.listens, orders: $.orders }),
    rowOrder: ["title"],
    scale: { method: "z-score", ddof: 1 },
    axes: ["PC1"],
    orient: { rule: "first-significant-loading", tolerance: 1e-8 },
    onConstant: "reject",
  }))
  const scores = yield* snapshot.pipe(
    Stats.project(fit, { axes: ["PC1"] }),
    Columns.select($ => ({ title: $.title, score: $.PC1 })),
    Rows.orderBy($ => [$.score.desc()]),
    Frame.collect,
  )
  return { loadings: fit.axes.PC1.loadings, scores }
}))

console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
