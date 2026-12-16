import { atLeast, calculation } from "@foldy/stats/adapter"
import { Effect } from "effect"
import { minimum, type Specification } from "../options.ts"
import { arima } from "./arima.ts"
import { benchmark } from "./benchmarks.ts"
import { smooth } from "./smoothing.ts"
import { freeze } from "./state.ts"

export const train = Effect.fnUntraced(function*(
  values: readonly number[], lastTime: number, step: number, spec: Specification,
) {
  const n = values.length
  yield* calculation(() => atLeast(n, minimum(spec), spec.method))
  const estimate = spec.method === "arima" ? yield* arima(values, spec)
    : spec.method === "ses" || spec.method === "holt" || spec.method === "holtWinters"
    ? yield* smooth(values, spec)
    : yield* calculation(() => benchmark(values, spec))
  return freeze({ n, lastTime, step, ...estimate })
})
