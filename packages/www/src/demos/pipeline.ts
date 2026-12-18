import { Effect } from "effect"
import { Frame } from "@foldy/frame"

// Each preview runs independently. No execution is implied by the intervening transformations.
const calls = Frame.fromRows([
  { route: "T7", delay: 7 },
  { route: "T7", delay: null },
  { route: "T7", delay: 5 },
  { route: "M2", delay: 2 },
])
const known = calls.pipe(Frame.requireValues("delay"))
const timed = known.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
const report = timed.pipe(
  Frame.groupBy($ => ({ route: $.route })),
  Frame.summarize($ => ({ n: Frame.count(), lateShare: Frame.share($.late) })),
  Frame.orderBy($ => [$.route.asc()]),
)
const includingUnknown = calls.pipe(
  Frame.groupBy($ => ({ route: $.route })),
  Frame.summarize($ => ({ n: Frame.count(), lateShare: Frame.share($.delay.gt(5)) })),
  Frame.orderBy($ => [$.route.asc()]),
)

const preview = <A extends object>(plan: Frame<A>, fields: { [K in keyof A]-?: string }) =>
  Frame.collect(plan).pipe(Effect.map(rows => ({
    rows,
    fields: Object.entries<string>(fields),
    nodes: Frame.explain(plan).nodes.map(node => node.kind),
  })))

export const stages = await Effect.runPromise(Effect.all([
  preview(calls, { route: "string", delay: "number | null" }),
  preview(known, { route: "string", delay: "number" }),
  preview(timed, { route: "string", delay: "number", late: "boolean" }),
  preview(report, { route: "string", n: "number", lateShare: "number | null" }),
  preview(includingUnknown, { route: "string", n: "number", lateShare: "number | null" }),
]).pipe(Effect.provide(Frame.local)))
