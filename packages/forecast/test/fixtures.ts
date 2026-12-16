import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Schema } from "effect"
import { expect } from "vitest"

export const series = Forecast.series({
  requires: { day: Schema.Number, copies: Schema.Number },
  time: $ => $.day, value: $ => $.copies,
})
export const options = { ...series, version: 1 } as const
export const table = (values: readonly number[]) => Frame.fromRows(values.map((copies, i) => ({ day: i + 1, copies })))
export function close(actual: readonly (number | null)[], expected: readonly number[], digits = 10) {
  expect(actual).toHaveLength(expected.length)
  expected.forEach((value, i) => expect(actual[i], `Entry ${i}`).toBeCloseTo(value, digits))
}
