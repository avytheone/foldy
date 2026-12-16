import type { Frame } from "@foldy/frame"
import { type ColumnSchemas, rowExpressionScope, type RequiredColumns, selectFloat64 } from "@foldy/frame/adapter"
import { calculation, fail, fingerprint, orderedSeries, readSample, selecting } from "@foldy/stats/adapter"
import { Effect } from "effect"
import type { SeriesOptions, Specification } from "../options.ts"

export type History = ReturnType<typeof orderedSeries>

export function prepare<C extends ColumnSchemas>(options: SeriesOptions<C>, spec: Specification) {
  const { step = 1, maxRows, requires } = options
  if (!(Number.isFinite(step) && step > 0)) fail("InvalidArgument", "step must be finite and positive")
  if (typeof options.time !== "function" || typeof options.value !== "function") {
    fail("InvalidArgument", "Expected time and value selectors")
  }
  const { scope, fields } = rowExpressionScope<RequiredColumns<C>>()
  const time = selecting("time", () => options.time(fields))
  const value = selecting("value", () => options.value(fields))
  const projection = { scope, entries: [["time", time], ["value", value]] } as const
  const bindings = fingerprint(projection, requires, {}, { configuration: spec })
  const limits = { missing: "fail" as const, ...(maxRows === undefined ? {} : { maxRows }) }
  const read = Effect.fnUntraced(function*<E, R>(frame: Frame<RequiredColumns<C>, E, R>) {
    const { data } = yield* readSample(selectFloat64(frame, projection), { time: "number", value: "number" }, limits)
    return yield* calculation(() => orderedSeries(data.time, data.value, step))
  })
  return { bindings, step, read }
}
