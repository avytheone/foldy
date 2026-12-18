import { Frame } from "@foldy/frame"
import { Effect } from "effect"

const visits = [
  42, 26, 15, 11, 12, 21, 48, 85, 128, 162, 175, 149,
  123, 108, 116, 128, 169, 210, 248, 229, 193, 139, 91, 62,
]
const week = [90, 100, 95, 105, 120, 80, 70]
export const traffic = Frame.fromRows(week.flatMap((percent, day) =>
  visits.map((n, hour) => ({
    day, hour, count: Math.round(n * percent / 100),
  })),
))

export const byHour = (hour: number) => traffic.pipe(
  Frame.where($ => $.hour.eq(hour)),
  Frame.summarize($ => ({ visits: Frame.sum($.count) })),
  Frame.collect,
  Effect.provide(Frame.local),
)
