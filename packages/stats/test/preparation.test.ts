import { Frame, Text, Time } from "@foldy/frame"
import { rowExpressionScope } from "@foldy/frame/adapter"
import { Schema } from "effect"
import { expect, test } from "vitest"
import { fingerprint } from "../src/internal/declaration.ts"

test("model identity includes parse policy and the named time zone independently of scope", () => {
  function key(timeZone: string, onInvalid: "null" | "fail") {
    const { scope, fields } = rowExpressionScope<{ at: string }>()
    const day = Time.localDate(Time.parseInstant(Text.trim(fields.at), { onInvalid }), { timeZone })
    const flag = Frame.ifElse(day.eq("2026-03-01"), 1, 0)
    return fingerprint({ scope, entries: [["firstDay", flag]] }, { at: Schema.String }, {}, {})
  }
  const expected = key("UTC", "fail")
  expect(key("UTC", "fail")).toBe(expected)
  expect(key("UTC", "null")).not.toBe(expected)
  expect(key("Europe/Moscow", "fail")).not.toBe(expected)
})
