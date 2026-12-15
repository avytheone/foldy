import { Frame } from "@foldy/frame"
import { expect } from "vitest"
import reference from "./reference.json" with { type: "json" }

export { reference }
export const rows = reference.sample.x.map((x, i) => ({ x, y: reference.sample.y[i]!, group: reference.sample.group[i]! }))
export const table = Frame.fromRows(rows)
export const alternatives = ["two-sided", "less", "greater"] as const

export function close(actual: readonly (number | null)[], expected: readonly (number | null)[], digits = 10) {
  expect(actual).toHaveLength(expected.length)
  expected.forEach((value, i) => {
    if (value === null) expect(actual[i]).toBeNull()
    else expect(actual[i], `Entry ${i}`).toBeCloseTo(value, digits)
  })
}
