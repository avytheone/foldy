import type { Frame } from "@foldy/frame"
import { type ColumnSchemas, rowExpressionScope, type RequiredColumns, selectFloat64 } from "@foldy/frame/adapter"
import { calculation, column, fail, fingerprint, orderedSeries, readSample } from "@foldy/stats/adapter"
import { Effect } from "effect"
import type { SeriesInput, Specification } from "../options.ts"

export type History = ReturnType<typeof orderedSeries>

export function prepare<C extends ColumnSchemas>(options: SeriesInput<C>, spec: Specification) {
  const { step = 1, maxRows, requires } = options
  if (!(Number.isFinite(step) && step > 0)) fail("InvalidArgument", "step must be finite and positive")
  const { scope, fields } = rowExpressionScope<RequiredColumns<C>>()
  const time = column(options.time, fields, "time")
  const value = column(options.value, fields, "value")
  const projection = { scope, entries: [["time", time], ["value", value]] } as const
  const bindings = fingerprint(projection, requires, {}, { configuration: spec })
  const limits = { missing: "fail" as const, ...(maxRows === undefined ? {} : { maxRows }) }
  const read = Effect.fnUntraced(function*<E, R>(frame: Frame<RequiredColumns<C>, E, R>) {
    const { data } = yield* readSample(selectFloat64(frame, projection), { time: "number", value: "number" }, limits)
    return yield* calculation(() => orderedSeries(data.time, data.value, step))
  })
  return { bindings, step, read }
}
