import { Effect } from "effect"
import { Agg, Frame, Rows } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// Side B randomized the booth to one of two matched shifts each week.
// Visitors and plays are measured during the booth shift only.
export const shifts = [
  { week: 1, visitors: 18, plays: 3, plain: 3, booth: 2 },
  { week: 2, visitors: 32, plays: 9, plain: 7, booth: 10 },
  { week: 3, visitors: 28, plays: 7, plain: 5, booth: 9 },
  { week: 4, visitors: 40, plays: 11, plain: 9, booth: 9 },
  { week: 5, visitors: 22, plays: 5, plain: 4, booth: 6 },
  { week: 6, visitors: 42, plays: 13, plain: 8, booth: 13 },
  { week: 7, visitors: 29, plays: 7, plain: 7, booth: 8 },
  { week: 8, visitors: 25, plays: 6, plain: 6, booth: 7 },
  { week: 9, visitors: 45, plays: 14, plain: 9, booth: 13 },
  { week: 10, visitors: 21, plays: 4, plain: 4, booth: 7 },
  { week: 11, visitors: 34, plays: 10, plain: 10, booth: 8 },
  { week: 12, visitors: 27, plays: 6, plain: 5, booth: 9 },
  // A separate launch night sold all four available copies. No matching shift.
  { week: 13, visitors: 60, plays: 24, plain: null, booth: 4 },
]

export const pilot = Frame.fromRows(shifts)
export const regular = pilot.pipe(Rows.where($ => $.week.lt(13)))

export const overview = Frame.withMaterialized(pilot, snapshot => Effect.all({
  gain: Stats.describe(snapshot, { value: $ => $.booth.sub($.plain), maxRows: 13 }),
  byTraffic: snapshot.pipe(
    Frame.groupBy($ => ({ busy: $.visitors.gte(30) })),
    Frame.summarize($ => ({
      pairs: Agg.countWhere($.plain.isNotNull()),
      gain: Agg.mean($.booth.sub($.plain)),
      spread: Agg.stdDev($.booth.sub($.plain)),
    })),
    Frame.collect,
  ),
}))

if (import.meta.main) {
  const { gain, byTraffic } = await Effect.runPromise(overview.pipe(Effect.provide(Frame.local)))
  console.log(gain)
  console.table(byTraffic)
}
