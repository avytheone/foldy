import { floatUnits, fromUnits } from "@foldy/frame/adapter"
import { betaRatio, logBetaKernel } from "./special.ts"

// A tiny error in a CDF can move a discrete quantile by a whole count.
// For short experiments use the exact rational p = a / d encoded by the
// input double. Every outcome has the same denominator d^n. Form both
// tails with integers, then round each requested probability only once.
function exactMasses(n: number, p: number) {
  if (n === 1) return { mass: [1 - p, p], lower: [1 - p, 1], upper: [p, 0] }
  if (n > 128 || p === 0 || p === 1) return
  const units = floatUnits(p)
  const shift = (units & -units).toString(2).length - 1
  const bits = 1074 - shift
  if (n * bits > 8192) return
  const a = units >> BigInt(shift), b = (1n << BigInt(bits)) - a
  const total = 1n << BigInt(bits * n)
  const scale = Number(total)
  const rounded = Number.isFinite(scale)
    ? (weight: bigint) => Number(weight) / scale
    : (weight: bigint) => fromUnits(weight << 1074n, total)
  const mass = [], lower = [], upper = []
  let weight = b ** BigInt(n), through = 0n
  for (let k = 0; k <= n; k++) {
    through += weight
    mass.push(rounded(weight))
    lower.push(rounded(through))
    upper.push(rounded(total - through))
    if (k < n) weight = weight * BigInt(n - k) * a / (BigInt(k + 1) * b)
  }
  return { mass, lower, upper }
}

/** Probabilities at integer k. Larger supports use the regularized beta tails directly. */
export function binomialProbabilities(n: number, p: number) {
  const table = exactMasses(n, p)
  const logPmf = (k: number) => {
    if (k === 0) return n === 0 ? 0 : n * Math.log1p(-p)
    if (k === n) return n * Math.log(p)
    return logBetaKernel(k, n - k, p) + Math.log(n / (k * (n - k)))
  }
  return {
    logPmf,
    pmf: (k: number) => table ? table.mass[k]! : Math.exp(logPmf(k)),
    cdf: (k: number) => k < 0 ? 0 : k >= n ? 1 : table ? table.lower[k]! : betaRatio(k + 1, n - k, p, true),
    survival: (k: number) => k < 0 ? 1 : k >= n ? 0 : table ? table.upper[k]! : betaRatio(k + 1, n - k, p),
  }
}
