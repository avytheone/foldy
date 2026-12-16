import { StatsError } from "@foldy/stats"
import { binaryUnit, calculation, fail, leastSquares, result, sum } from "@foldy/stats/adapter"
import { Effect } from "effect"
import type { ArimaOptions } from "../options.ts"
import type { Estimate } from "./state.ts"
import { normalize } from "./numbers.ts"
import { minimize } from "./optimize.ts"

// Levinson recursion maps partial autocorrelations inside (-1, 1) to
// stationary AR coefficients. Negate the result for the plus-sign MA convention.
function coefficients(x: readonly number[]) {
  let a: number[] = []
  for (const u of x) {
    const k = (2 * u - 1) * 0.9999
    a = a.map((v, j) => v - k * a[a.length - j - 1]!)
    a.push(k)
  }
  return a
}

/** Step down the reflection coefficients. Used for both OLS and saved models. */
export function stationary(ar: readonly number[]) {
  let a = ar
  while (a.length) {
    const k = a[a.length - 1]!
    if (!(Math.abs(k) < 1)) return false
    a = a.slice(0, -1).map((v, j) => (v + k * a[a.length - j - 2]!) / (1 - k * k))
  }
  return true
}

export const arima = Effect.fnUntraced(function*(values: readonly number[], spec: ArimaOptions) {
  const { order: [p, d, q], constant } = spec
  const { origin, unit, y } = normalize(values, !!constant && d === 0)
  let z = y
  const anchors: number[] = []
  for (let i = 0; i < d; i++) {
    anchors.push(i === 0 ? values[values.length - 1]! : z[z.length - 1]! * unit)
    z = z.slice(1).map((v, j) => v - z[j]!)
  }
  const n = z.length
  if (p + q > 0 && z.every(v => v === z[0])) {
    return yield* new StatsError({ reason: "ConstantSample", message: "AR or MA terms need variation after differencing" })
  }
  const u = new Float64Array(n), v = new Float64Array(n)
  // Condition on the first p observations and zero earlier innovations.
  // For fixed AR and MA coefficients the residual is u[t] - intercept * v[t].
  // Projecting u onto v fits the intercept exactly in every evaluation.
  function filter(ar: readonly number[], ma: readonly number[]) {
    let uv = 0, vv = 0
    for (let t = p; t < n; t++) {
      let a = z[t]!, b = 1
      for (let j = 0; j < p; j++) a -= ar[j]! * z[t - j - 1]!
      for (let j = 0; j < q && j < t - p; j++) {
        a -= ma[j]! * u[t - j - 1]!
        b -= ma[j]! * v[t - j - 1]!
      }
      u[t] = a
      v[t] = b
      uv += a * b
      vv += b * b
    }
    const intercept = constant ? uv / vv : 0
    const sse = sum(n - p, i => (u[i + p]! - intercept * v[i + p]!) ** 2)
    return { ar, ma, intercept, sse }
  }

  function evaluate(x: readonly number[]) {
    return filter(coefficients(x.slice(0, p)), coefficients(x.slice(p)).map(k => -k))
  }

  let fit: ReturnType<typeof filter> | undefined
  if (!p && !q) fit = filter([], [])
  else if (!q) {
    // When the unconstrained AR solution is stationary, QR is sufficient.
    const columns = Array.from({ length: p }, (_, j) => z.slice(p - j - 1, n - j - 1))
    // Keep the intercept column on the same scale as the lags. Otherwise a
    // large common offset can make the centered design look rank deficient.
    if (constant) columns.push(Array<number>(n - p).fill(binaryUnit(z)))
    const { beta } = yield* calculation(() => leastSquares(columns, z.slice(p)))
    const ar = beta.slice(0, p)
    if (stationary(ar)) fit = filter(ar, [])
  }
  if (!fit) {
    const starts = [0.5, 0.25, 0.75].map(x => Array.from({ length: p + q }, (_, j) => j === 0 || j === p ? x : 0.5))
    const x = yield* minimize(x => evaluate(x).sse, starts)
    fit = evaluate(x)
  }

  const { ar, ma, intercept, sse } = fit
  return yield* calculation((): Estimate => {
    if (!stationary(ar) || !stationary(ma.map(k => -k))) {
      fail("NumericRange", "The fitted AR or MA roots are too close to the stability boundary")
    }
    const observations = d === 0 ? values.slice(n - p) : z.slice(n - p).map(x => result(x * unit, "AR observation"))
    const innovations = Array.from({ length: q }, (_, j) => {
      const t = n - q + j
      return result((u[t]! - intercept * v[t]!) * unit, "MA innovation")
    })
    const df = n - p - (p + q + Number(constant))
    return {
      parameters: {
        method: "arima", ar, ma, observations, innovations, anchors: anchors.map(x => result(x, "Integration anchor")),
        intercept: result((intercept + origin * (1 - sum(p, i => ar[i]!))) * unit, "ARIMA intercept"),
      },
      residualStdError: result(Math.sqrt(sse / df) * unit, "Innovation scale"),
    }
  })
})
