import { Effect, Random } from "effect"
import { calculation, fail, finite, positive, probability, result, StatsError } from "./error.ts"
import { binomialProbabilities } from "./internal/binomial.ts"
import {
  betaQuantile, betaRatio, fRatio, gammaRatio, logBeta, logBetaKernel, logGamma, logGammaKernel, logSqrt2Pi,
  logGammaSecondDifference, maxShape, minShape, normalCdf, normalQuantile, positiveInverse, scaledGammaRatio, tCdf, tQuantile,
} from "./internal/special.ts"

type Query = (value: number) => number
type Invert = (p: number, upper: boolean) => number
type Estimate = Effect.Effect<number, StatsError>

export interface ProbabilityDistribution {
  readonly name: string
  /** Null when the theoretical moment does not exist. */
  readonly mean: number | null
  readonly variance: number | null
  /** P(X <= x). */
  readonly cdf: Query
  /** P(X > x), evaluated directly in the upper tail. */
  readonly survival: Query
  /** Lower inverse. For counts, the smallest supported k with P(X <= k) >= p. */
  readonly quantile: (p: number) => Estimate
  /** Invert P(X > x) without first computing 1 - p. */
  readonly inverseSurvival: (p: number) => Estimate
  /** Draw using Effect's current Random service. */
  readonly draw: Estimate
  readonly sample: (size: number) => Effect.Effect<ReadonlyArray<number>, StatsError>
}

export interface ContinuousDistribution extends ProbabilityDistribution {
  readonly kind: "continuous"
  readonly pdf: Query
  readonly logPdf: Query
}

export interface DiscreteDistribution extends ProbabilityDistribution {
  readonly kind: "discrete"
  readonly pmf: Query
  readonly logPmf: Query
}

export type Distribution = ContinuousDistribution | DiscreteDistribution

interface Law {
  readonly name: string
  readonly mean: number | null
  readonly variance: number | null
  readonly cdf: Query
  readonly survival: Query
  readonly inverse: Invert
}

function common(law: Law): ProbabilityDistribution {
  const { name, mean, variance, cdf, survival, inverse } = law
  if (mean !== null) result(mean, name + " mean")
  if (variance !== null) result(variance, name + " variance")
  const invert = (p: number, upper: boolean) => calculation(() => {
    const x = inverse(probability(p, "p"), upper)
    return p === 0 || p === 1 ? x : result(x, name + " quantile")
  })
  // Zero is a possible RNG output. Map just that endpoint to the middle
  // of the first binary64 probability cell, away from infinite quantiles.
  const draw = Effect.flatMap(Random.next, p => invert(p === 0 ? 2 ** -54 : p, false))
  const sample = Effect.fn("Distribution.sample")(function*(size: number) {
    if (!Number.isSafeInteger(size) || size < 0 || size > 0xffff_ffff) {
      return yield* new StatsError({ reason: "InvalidArgument", message: "Sample size must be an integer in [0, 4294967295]" })
    }
    const rng = yield* Random.Random
    const values: number[] = []
    for (let i = 0; i < size; i += 128) {
      if (i > 0) yield* Effect.yieldNow
      yield* calculation(() => {
        for (let j = i; j < Math.min(size, i + 128); j++) {
          const p = rng.nextDoubleUnsafe()
          values.push(result(inverse(p === 0 ? 2 ** -54 : p, false), name + " draw"))
        }
      })
    }
    return values
  })
  return {
    name, mean, variance, cdf, survival, quantile: p => invert(p, false),
    inverseSurvival: p => invert(p, true), draw, sample,
  }
}

function continuous(law: Law & { logPdf: Query }): ContinuousDistribution {
  const logPdf = law.logPdf
  return Object.freeze({ ...common(law), kind: "continuous", logPdf, pdf: (x: number) => Math.exp(logPdf(x)) })
}

// For an integer-valued distribution the survival probability at k excludes k.
function discrete(law: Omit<Law, "inverse"> & {
  min: number; max: number; logPmf: Query; pmf?: Query
}): DiscreteDistribution {
  const { min, max } = law
  const cdf = (x: number) => Number.isNaN(x) ? NaN : x < min ? 0 : x >= max ? 1 : law.cdf(Math.floor(x))
  const survival = (x: number) => Number.isNaN(x) ? NaN : x < min ? 1 : x >= max ? 0 : law.survival(Math.floor(x))
  const supported = (x: number) => Number.isInteger(x) && x >= min && x <= max
  const logPmf = (x: number) => Number.isNaN(x) ? NaN : supported(x) ? law.logPmf(x) : -Infinity
  const pmf = law.pmf ?? (x => Math.exp(law.logPmf(x)))
  const inverse = (p: number, upper: boolean) => {
    if (p === 0) return upper ? max : min
    if (p === 1) return upper ? min : max
    const reached = (x: number) => upper ? survival(x) <= p : cdf(x) >= p
    let lo = min - 1, hi = max
    if (hi === Infinity) {
      hi = Math.max(1, min)
      while (!reached(hi)) {
        lo = hi
        if (hi >= Number.MAX_SAFE_INTEGER / 2) return Infinity
        hi *= 2
      }
    }
    while (lo + 1 < hi) {
      const mid = lo + Math.floor((hi - lo) / 2)
      if (reached(mid)) hi = mid
      else lo = mid
    }
    return hi
  }
  return Object.freeze({
    ...common({ ...law, inverse, cdf, survival }), kind: "discrete", logPmf,
    pmf: (x: number) => Number.isNaN(x) ? NaN : supported(x) ? pmf(x) : 0,
  })
}

function positiveInverseFor(cdf: Query, survival: Query): Invert {
  return (p, upper) => {
    if (p === 0) return upper ? Infinity : 0
    if (p === 1) return upper ? 0 : Infinity
    const q = Math.min(p, 1 - p)
    return (p > 0.5) !== upper
      ? positiveInverse(x => survival(x) <= q)
      : positiveInverse(x => cdf(x) >= q)
  }
}

function shape(value: number, name: string) {
  // Bound the series work at the gamma transition and avoid shapes that
  // are indistinguishable from zero in the complementary probability.
  if (!(finite(value, name) >= minShape && value <= maxShape)) fail("InvalidArgument", `${name} must be in [1e-8, 1e8]`)
  return value
}
const atZero = (shape: number, finiteLimit: number) => shape === 1 ? finiteLimit : shape < 1 ? Infinity : -Infinity

function parameters<T extends object>(options: T): T {
  if (!options || typeof options !== "object" || Array.isArray(options)) fail("InvalidArgument", "Expected named parameters")
  return options
}

function normal(options: { readonly mean?: number; readonly stdDev?: number } = {}) {
  return calculation(() => {
    const { mean = 0, stdDev = 1 } = parameters(options)
    finite(mean, "mean")
    positive(stdDev, "stdDev")
    const z = (x: number) => (x - mean) / stdDev
    return continuous({
      name: "normal", mean, variance: stdDev ** 2,
      logPdf: x => -logSqrt2Pi - Math.log(stdDev) - 0.5 * z(x) ** 2,
      cdf: x => normalCdf(z(x)), survival: x => normalCdf(-z(x)),
      inverse: (p, upper) => mean + (upper ? -stdDev : stdDev) * normalQuantile(p),
    })
  })
}

function logNormal(options: { readonly meanLog?: number; readonly stdDevLog?: number } = {}) {
  return calculation(() => {
    const { meanLog = 0, stdDevLog = 1 } = parameters(options)
    finite(meanLog, "meanLog")
    positive(stdDevLog, "stdDevLog")
    const varianceLog = stdDevLog ** 2
    const z = (x: number) => (Math.log(x) - meanLog) / stdDevLog
    const mean = Math.exp(meanLog + varianceLog / 2)
    const factor = Math.expm1(varianceLog)
    return continuous({
      name: "logNormal", mean,
      variance: Number.isFinite(factor) ? mean * factor * mean : Math.exp(2 * (meanLog + varianceLog)),
      logPdf: x => x <= 0 ? -Infinity : -Math.log(x) - Math.log(stdDevLog) - logSqrt2Pi - 0.5 * z(x) ** 2,
      cdf: x => x <= 0 ? 0 : normalCdf(z(x)), survival: x => x <= 0 ? 1 : normalCdf(-z(x)),
      inverse: (p, upper) => Math.exp(meanLog + (upper ? -stdDevLog : stdDevLog) * normalQuantile(p)),
    })
  })
}

function uniform(options: { readonly min?: number; readonly max?: number } = {}) {
  return calculation(() => {
    const { min = 0, max = 1 } = parameters(options)
    const width = finite(max, "max") - finite(min, "min")
    positive(width, "max - min")
    return continuous({
      name: "uniform", mean: min + width / 2, variance: width / 12 * width,
      logPdf: x => Number.isNaN(x) ? NaN : x >= min && x <= max ? -Math.log(width) : -Infinity,
      cdf: x => x < min ? 0 : x > max ? 1 : (x - min) / width,
      survival: x => x < min ? 1 : x > max ? 0 : (max - x) / width,
      inverse: (p, upper) => p > 0.5
        ? upper ? min + width * (1 - p) : max - width * (1 - p)
        : upper ? max - width * p : min + width * p,
    })
  })
}

function exponential(options: { readonly rate: number }) {
  return calculation(() => {
    const rate = positive(options?.rate, "rate")
    return continuous({
      name: "exponential", mean: 1 / rate, variance: (1 / rate) ** 2,
      logPdf: x => x < 0 ? -Infinity : Math.log(rate) - rate * x,
      cdf: x => x <= 0 ? 0 : -Math.expm1(-rate * x),
      survival: x => x <= 0 ? 1 : Math.exp(-rate * x),
      inverse: (p, upper) => -(upper ? Math.log(p) : Math.log1p(-p)) / rate,
    })
  })
}

function gammaLaw(name: string, a: number, rate: number) {
  const cdf = (x: number) => scaledGammaRatio(a, rate, x)
  const survival = (x: number) => scaledGammaRatio(a, rate, x, true)
  return continuous({
    name, mean: a / rate, variance: a / rate / rate, cdf, survival,
    logPdf: x => x < 0 || x === Infinity ? -Infinity : x === 0 ? atZero(a, Math.log(rate))
      : rate * x < 1e-300 ? a * Math.log(rate) + (a - 1) * Math.log(x) - logGamma(a)
        : logGammaKernel(a, rate * x) - Math.log(x),
    inverse: positiveInverseFor(cdf, survival),
  })
}

function gamma(options: { readonly shape: number; readonly rate: number }) {
  return calculation(() => gammaLaw("gamma", shape(options?.shape, "shape"), positive(options?.rate, "rate")))
}

function chiSquare(options: { readonly df: number }) {
  return calculation(() => gammaLaw("chiSquare", shape(options?.df, "df") / 2, 0.5))
}

function beta(options: { readonly alpha: number; readonly beta: number }) {
  return calculation(() => {
    const a = shape(options?.alpha, "alpha"), b = shape(options?.beta, "beta")
    const mean = a / (a + b)
    return continuous({
      name: "beta", mean, variance: mean * (b / (a + b)) / (a + b + 1),
      logPdf: x => x < 0 || x > 1 ? -Infinity : x === 0 ? atZero(a, Math.log(b)) : x === 1 ? atZero(b, Math.log(a))
        : logBetaKernel(a, b, x) - Math.log(x) - Math.log1p(-x),
      cdf: x => betaRatio(a, b, x), survival: x => betaRatio(a, b, x, true),
      inverse: (p, upper) => betaQuantile(a, b, p, upper),
    })
  })
}

function studentT(options: { readonly df: number }) {
  return calculation(() => {
    const df = shape(options?.df, "df")
    const offset = -logBeta(0.5, df / 2) - Math.log(df) / 2
    return continuous({
      name: "studentT", mean: df > 1 ? 0 : null, variance: df > 2 ? df / (df - 2) : null,
      logPdf: x => offset - (df + 1) / 2 * (Math.abs(x) > 1e150
        ? 2 * Math.log(Math.abs(x)) - Math.log(df) : Math.log1p(x * x / df)),
      cdf: x => tCdf(df, x), survival: x => tCdf(df, -x),
      inverse: (p, upper) => (upper ? -1 : 1) * tQuantile(df, p),
    })
  })
}

function f(options: { readonly df1: number; readonly df2: number }) {
  return calculation(() => {
    const a = shape(options?.df1, "df1"), b = shape(options?.df2, "df2")
    const cdf = (x: number) => fRatio(a, b, x, false)
    const survival = (x: number) => fRatio(a, b, x, true)
    return continuous({
      name: "f", mean: b > 2 ? b / (b - 2) : null,
      variance: b > 4 ? 2 * (b / (b - 2)) ** 2 * (a + b - 2) / a / (b - 4) : null,
      logPdf: x => {
        if (x < 0 || x === Infinity) return -Infinity
        if (x === 0) return atZero(a / 2, 0)
        const r = a / b * x
        if (r > 1e300 || r < 1e-300) {
          const power = r < 1 ? a / 2 : -b / 2
          return power * (Math.log(a / b) + Math.log(x)) - logBeta(a / 2, b / 2) - Math.log(x)
        }
        return logBetaKernel(a / 2, b / 2, r / (1 + r), 1 / (1 + r)) - Math.log(x)
      },
      cdf, survival, inverse: positiveInverseFor(cdf, survival),
    })
  })
}

function weibull(options: { readonly shape: number; readonly scale: number }) {
  return calculation(() => {
    const k = shape(options?.shape, "shape"), scale = positive(options?.scale, "scale")
    const mean = Math.exp(Math.log(scale) + logGamma(1 + 1 / k))
    const dispersion = Math.expm1(logGammaSecondDifference(1 / k))
    const exponent = (x: number) => {
      const ratio = x / scale
      return ratio < 1e-300 || ratio === Infinity
        ? Math.exp(k * (Math.log(x) - Math.log(scale))) : ratio ** k
    }
    return continuous({
      name: "weibull", mean, variance: mean * dispersion * mean,
      logPdf: x => x < 0 || x === Infinity ? -Infinity : x === 0 ? atZero(k, -Math.log(scale))
        : Math.log(k) - Math.log(scale) + (k - 1) * (Math.log(x) - Math.log(scale)) - exponent(x),
      cdf: x => x <= 0 ? 0 : -Math.expm1(-exponent(x)),
      survival: x => x <= 0 ? 1 : Math.exp(-exponent(x)),
      inverse: (p, upper) => scale * (-(upper ? Math.log(p) : Math.log1p(-p))) ** (1 / k),
    })
  })
}

function binomialLaw(name: string, trials: number, chance: number) {
  const p = probability(chance, "probability")
  if (!Number.isSafeInteger(trials) || trials < 0 || trials > 1e8) fail("InvalidArgument", "trials must be an integer in [0, 100000000]")
  return discrete({
    name, min: p === 1 ? trials : 0, max: p === 0 ? 0 : trials,
    mean: trials * p, variance: trials * p * (1 - p),
    ...binomialProbabilities(trials, p),
  })
}

function binomial(options: { readonly trials: number; readonly probability: number }) {
  return calculation(() => binomialLaw("binomial", options?.trials, options?.probability))
}

function bernoulli(options: { readonly probability: number }) {
  return calculation(() => binomialLaw("bernoulli", 1, options?.probability))
}

function poisson(options: { readonly rate: number }) {
  return calculation(() => {
    const rate = finite(options?.rate, "rate")
    if (rate < 0 || rate > 1e8) fail("InvalidArgument", "Poisson rate must be in [0, 100000000]")
    return discrete({
      name: "poisson", min: 0, max: rate === 0 ? 0 : Infinity, mean: rate, variance: rate,
      logPmf: k => k === 0 ? -rate : logGammaKernel(k, rate) - Math.log(k),
      cdf: k => gammaRatio(k + 1, rate, true), survival: k => gammaRatio(k + 1, rate),
    })
  })
}

/** Counts trials through the first success. Support starts at 1. */
function geometric(options: { readonly probability: number }) {
  return calculation(() => {
    const p = positive(probability(options?.probability, "probability"), "probability")
    const log = Math.log1p(-p)
    return discrete({
      name: "geometric", min: 1, max: p === 1 ? 1 : Infinity, mean: 1 / p, variance: (1 - p) / p / p,
      logPmf: k => k === 1 ? Math.log(p) : Math.log(p) + (k - 1) * log,
      cdf: k => -Math.expm1(k * log), survival: k => Math.exp(k * log),
    })
  })
}

/** Counts failures before the specified number of successes. */
function negativeBinomial(options: { readonly successes: number; readonly probability: number }) {
  return calculation(() => {
    const r = shape(options?.successes, "successes")
    if (!Number.isInteger(r)) fail("InvalidArgument", "successes must be an integer")
    const p = positive(probability(options?.probability, "probability"), "probability")
    return discrete({
      name: "negativeBinomial", min: 0, max: p === 1 ? 0 : Infinity,
      mean: r * (1 - p) / p, variance: r * (1 - p) / p / p,
      logPmf: k => k === 0 ? r * Math.log(p) : logBetaKernel(r, k, p) - Math.log(k),
      cdf: k => betaRatio(r, k + 1, p), survival: k => betaRatio(r, k + 1, p, true),
    })
  })
}

/** Validate parameters once. Density, mass and probability queries are pure.
 * Inversion and random draws are Effects with a typed StatsError channel.
 */
export const Distribution = {
  normal, logNormal, uniform, exponential, gamma, beta, weibull, studentT, chiSquare, f,
  bernoulli, binomial, poisson, geometric, negativeBinomial,
} as const
