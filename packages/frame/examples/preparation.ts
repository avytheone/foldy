import { Effect } from "effect"
import { Frame, Num, Text, Time } from "@foldy/frame"

const adjustments = Frame.fromRows([
  { sku: " rl-7 ", delta: -2, at: "2026-03-01T20:59:00Z" },
  { sku: "RL-7", delta: 0, at: "2026-03-01T21:00:00Z" },
  { sku: "orb", delta: null, at: "2026-02-30T12:00:00Z" },
])
const plan = adjustments.pipe(
  Frame.derive($ => ({ instant: Time.parseInstant($.at, { onInvalid: "null" }) })),
  Frame.select($ => ({
    sku: Text.upper(Text.trim($.sku)),
    magnitude: Num.abs($.delta),
    day: Time.localDate($.instant, { timeZone: "Europe/Moscow" }),
    invalidAt: $.at.isNotNull().and($.instant.isNull()),
  })),
)
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
