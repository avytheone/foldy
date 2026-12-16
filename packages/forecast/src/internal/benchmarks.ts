import { Float64Moments } from "@foldy/frame/adapter"
import { result } from "@foldy/stats/adapter"
import type { Specification } from "../options.ts"
import type { Estimate } from "./state.ts"
import { Squares } from "./numbers.ts"

type Benchmark = Extract<Specification, { method: "mean" | "movingAverage" | "naive" | "drift" | "seasonalNaive" }>

export function benchmark(values: readonly number[], spec: Benchmark): Estimate {
  const { method } = spec, n = values.length, last = values[n - 1]!
  if (method === "mean" || method === "movingAverage") {
    const window = method === "mean" ? n : spec.window
    const sample = new Float64Moments()
    for (let i = n - window; i < n; i++) sample.add(values[i]!)
    const level = result(sample.mean()!, "Mean"), deviation = sample.stdDev()
    return {
      parameters: method === "mean" ? { method, level } : { method, level, window },
      residualStdError: deviation === null ? null : result(deviation, "Sample standard deviation"),
    }
  }
  if (method === "drift") {
    const differences = new Float64Moments()
    for (let i = 1; i < n; i++) differences.addDifference(values[i]!, values[i - 1]!)
    const slope = result(differences.mean()!, "Drift"), deviation = differences.stdDev()
    return { parameters: { method, last, slope }, residualStdError: deviation === null ? null : result(deviation, "Drift error") }
  }
  const lag = method === "naive" ? 1 : spec.period
  const squares = new Squares()
  for (let i = lag; i < n; i++) squares.add(values[i]! - values[i - lag]!)
  return {
    parameters: method === "naive" ? { method, last } : { method, cycle: values.slice(-lag) },
    residualStdError: n === lag ? null : squares.root(n - lag),
  }
}
