import { codec, fail, type Identity } from "@foldy/stats/adapter"
import { Schema } from "effect"
import { minimum, type Specification } from "../options.ts"
import { stationary } from "./arima.ts"
import { freeze, parameters, type Trained } from "./state.ts"

function wire<I extends string, V extends number>([id, version]: Identity<I, V>, bindings: string, step: number) {
  return Schema.Struct({
    format: Schema.Literal("foldy/forecast/1"), id: Schema.Literal(id), version: Schema.Literal(version),
    step: Schema.Literal(step), bindings: Schema.Literal(bindings),
    n: Schema.Int, lastTime: Schema.Finite, parameters,
    residualStdError: Schema.NullOr(Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0))),
  })
}

export type ForecastSnapshot<I extends string, V extends number> = ReturnType<typeof wire<I, V>>["Type"]

function compatible({ parameters: state, n, residualStdError }: Trained, spec: Specification) {
  if (state.method !== spec.method || n < minimum(spec) || n > 0xffff_ffff) return false
  const noScale = spec.method === "movingAverage" ? spec.window === 1
    : spec.method === "seasonalNaive" ? n === spec.period
    : spec.method === "drift" ? n === 2 : (spec.method === "mean" || spec.method === "naive") && n === 1
  if (noScale !== (residualStdError === null)) return false
  switch (state.method) {
    case "naive": case "mean": case "drift": return true
    case "movingAverage": return spec.method === "movingAverage" && state.window === spec.window
    case "seasonalNaive": return spec.method === "seasonalNaive" && state.cycle.length === spec.period
    case "ses": return spec.method === "ses" && (spec.alpha === undefined || state.alpha === spec.alpha)
    case "holt": case "holtWinters": {
      if (spec.method !== "holt" && spec.method !== "holtWinters") return false
      if ((spec.alpha !== undefined && state.alpha !== spec.alpha) || (spec.beta !== undefined && state.beta !== spec.beta)
        || state.damping !== spec.damping) return false
      return state.method === "holt" || (spec.method === "holtWinters" && state.season.length === spec.period
        && state.alpha + state.gamma <= 1 && (spec.gamma === undefined || state.gamma === spec.gamma))
    }
    case "arima": {
      if (spec.method !== "arima") return false
      const [p, d, q] = spec.order
      return state.ar.length === p && state.ma.length === q && state.observations.length === p
        && state.innovations.length === q && state.anchors.length === d && (!!spec.constant || state.intercept === 0)
        && stationary(state.ar) && stationary(state.ma.map(k => -k))
    }
  }
}

export function forecastCodec<I extends string, V extends number, M extends Trained>(
  identity: Identity<I, V>, bindings: string, step: number, spec: Specification, wrap: (state: Trained) => M,
) {
  const [id, version] = identity
  return codec<I, V, M, ForecastSnapshot<I, V>>(identity, wire(identity, bindings, step), fit => ({
    format: "foldy/forecast/1", id, version, bindings, step, n: fit.n, lastTime: fit.lastTime,
    parameters: fit.parameters, residualStdError: fit.residualStdError,
  }), data => {
    if (!compatible(data, spec)) fail("InvalidArgument", "Forecast parameters do not match the declaration or history length")
    const { n, lastTime, parameters, residualStdError } = data
    return wrap(freeze({ n, lastTime, step, parameters, residualStdError }))
  })
}
