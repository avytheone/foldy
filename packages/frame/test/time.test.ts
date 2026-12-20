import { expect, layer } from "@effect/vitest"
import { Frame, Time } from "@foldy/frame"
import { Effect } from "effect"

const invalidDates = [
  "", " ", "0000-01-01", "1900-02-29", "2026-02-30", "2024-04-31", "2024-00-01", "2024-13-01",
  "2024-01-00", "2024-1-2", "2024-01-02\n", "02/01/2024", "2024-01-02T00:00:00Z",
]
const invalidInstants = [
  "", "2026-03-01", "2026-03-01T21:00:00", "2026-02-30T12:00:00Z", "1900-02-29T12:00:00Z",
  "2024-03-01T24:00:00Z", "2024-03-01T00:60:00Z", "2024-03-01T00:00:60Z", "2024-03-01T00:00:00.1234Z",
  "2024-03-01T00:00:00+24:00", "2024-03-01T00:00:00-03:60", "2024-03-01T00:00:00+0300",
  "2024-03-01 00:00:00Z", "2024-03-01T00:00Z", " 2024-03-01T00:00:00Z", "2024-03-01T00:00:00Z\n",
]

layer(Frame.local)("Calendar dates and instants", it => {
  it.effect("validates the calendar, including centuries and years below 100", () => Effect.gen(function*() {
    const days = ["0001-01-01", "0096-02-29", "2000-02-29", "2024-02-29", "9999-12-31"]
    const query = Frame.fromRows(days.map(day => ({ day }))).pipe(Frame.select($ => ({ date: Time.parseDate($.day) })))
    expect(yield* Frame.collect(query)).toEqual(days.map(date => ({ date })))
  }))

  it.effect("rejects malformed present values with a stable rule and keeps invalid input in soft mode", () => Effect.gen(function*() {
    for (const [parse, invalid, rule] of [
      [Time.parseDate, invalidDates, "invalid-date"],
      [Time.parseInstant, invalidInstants, "invalid-instant"],
    ] as const) {
      for (const raw of invalid) {
        const strict = Frame.fromRows([{ raw }]).pipe(Frame.select($ => ({ parsed: parse($.raw) })))
        yield* Frame.check(strict)
        expect(yield* Effect.flip(Frame.collect(strict))).toMatchObject({ _tag: "DataViolation", rule })
      }
      const soft = Frame.fromRows(invalid.map(raw => ({ raw }))).pipe(
        Frame.derive($ => ({ parsed: parse($.raw, { onInvalid: "null" }) })),
      )
      expect(yield* Frame.collect(soft)).toEqual(invalid.map(raw => ({ raw, parsed: null })))
    }
  }))

  it.effect("does not fail on missing values or evaluate unselected branches", () => Effect.gen(function*() {
    const input = Frame.fromRows<{ at?: string | null | undefined }>([{}, { at: null }, { at: undefined }])
    expect(yield* Frame.collect(input.pipe(Frame.select($ => ({
      instant: Time.parseInstant($.at), date: Time.parseDate($.at),
      guarded: Frame.ifElse($.at.isNull(), null, Time.parseInstant(Frame.literal("bad"))),
    }))))).toEqual(Array(3).fill({ instant: null, date: null, guarded: null }))
  }))

  it.effect("keeps milliseconds and offsets independent of the host time zone", () => Effect.gen(function*() {
    const data = [
      ["1969-12-31T23:59:59.999Z", -1, "1970-01-01"],
      ["1970-01-01T03:00:00+03:00", 0, "1970-01-01"],
      ["1969-12-31T18:30:00.1-05:30", 100, "1970-01-01"],
      ["1970-01-01T00:00:00.01Z", 10, "1970-01-01"],
      ["2024-02-29T20:59:59.999Z", 1709240399999, "2024-02-29"],
      ["2024-02-29T21:00:00Z", 1709240400000, "2024-03-01"],
      ["2026-03-02T03:00:00+03:00", 1772409600000, "2026-03-02"],
    ] as const
    const query = Frame.fromRows(data.map(([at]) => ({ at }))).pipe(Frame.select($ => {
      const instant = Time.parseInstant($.at)
      return { instant, day: Time.localDate(instant, { timeZone: "Europe/Moscow" }) }
    }))
    expect(yield* Frame.collect(query)).toEqual(data.map(([, instant, day]) => ({ instant, day })))
  }))

  it.effect("captures options and rejects a date outside the four-digit calendar", () => Effect.gen(function*() {
    const zone = { timeZone: "UTC" }
    const options: { onInvalid: "fail" | "null" } = { onInvalid: "null" }
    const query = Frame.fromRows([{ at: "bad" }, { at: "9999-12-31T23:59:59-01:00" }]).pipe(
      Frame.select($ => ({ day: Time.localDate(Time.parseInstant($.at, options), zone) })),
    )
    options.onInvalid = "fail"
    zone.timeZone = "invalid"
    expect(yield* Frame.preview(query, { rows: 1 })).toEqual([{ day: null }])
    expect(yield* Effect.flip(Frame.collect(query))).toMatchObject({ _tag: "DataViolation", rule: "local-date-range" })
  }))

  it.effect("distinguishes malformed milliseconds from dates outside the calendar", () => Effect.gen(function*() {
    const max = 8_640_000_000_000_000
    for (const ms of [NaN, Infinity, -1.5, max + 1, -max, max]) {
      const source = Frame.fromRows([{ instant: ms as Time.Instant }])
      const plan = source.pipe(Frame.select($ => ({ day: Time.localDate($.instant, { timeZone: "UTC" }) })))
      yield* Frame.check(plan)
      const rule = Math.abs(ms) === max ? "local-date-range" : "invalid-instant"
      expect(yield* Effect.flip(Frame.collect(plan))).toMatchObject({ _tag: "DataViolation", rule })
    }
  }))
})
