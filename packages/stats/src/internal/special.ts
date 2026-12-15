// Positive arguments only. Form each small tail directly. The recurrences
// follow NIST DLMF sections 5.11, 8.7, 8.9 and 8.17. See docs/distributions.md.
export const logSqrt2Pi = Math.log(2 * Math.PI) / 2
const logSqrtPi = Math.log(Math.PI) / 2
const eps = 2 * Number.EPSILON
const limit = 100_000
export const minShape = 1e-8, maxShape = 1e8

// Stirling correction for z >= 10, through the z^-15 term.
const stirling = [1 / 12, -1 / 360, 1 / 1260, -1 / 1680, 1 / 1188, -691 / 360360, 1 / 156, -3617 / 122400]
function correction(z: number) {
  const x = 1 / (z * z)
  let terms = 0
  for (let i = stirling.length - 1; i >= 0; i--) terms = stirling[i]! + x * terms
  return terms / z
}

// Taylor coefficients of log Γ(1 + h) at h = 0. Keep h separate so a
// sub-ULP increment is not lost before computing an upper gamma tail.
function logGammaRemainder(h: number): number {
  return 0.8224670334241132 + h * (-0.40068563438653143 +
    h * (0.27058080842778455 + h * (-0.20738555102867398 + h * (0.1695571769974082 +
      h * (-0.1440498967688461 + h * 0.12550966952474302)))))
}

function logGamma1p(h: number): number {
  return h * (-0.5772156649015329 + h * logGammaRemainder(h))
}

// log Γ(1 + 2h) − 2 log Γ(1 + h). Cancel the linear terms analytically.
export function logGammaSecondDifference(h: number): number {
  return h < 0.005
    ? 2 * h * h * (2 * logGammaRemainder(2 * h) - logGammaRemainder(h))
    : logGamma(1 + 2 * h) - 2 * logGamma(1 + h)
}

export function logGamma(z: number): number {
  if (z < 0.01) return logGamma1p(z) - Math.log(z)
  if (Math.abs(z - 1) < 0.01) return logGamma1p(z - 1)
  if (z === 0.5) return logSqrtPi
  if (z === 1 || z === 2) return 0
  let shift = 0
  while (z < 10) {
    shift -= Math.log(z)
    z++
  }
  return ((z - 0.5) * Math.log(z) - z + logSqrt2Pi + shift) + correction(z)
}

// log Γ(b + h) − log Γ(b), stable for small positive increments.
function logGammaIncrement(b: number, h: number) {
  let shift = 0
  while (b < 10) {
    shift -= Math.log1p(h / b)
    b++
  }
  const ratio = Math.log1p(h / b)
  let delta = 0
  for (let i = stirling.length - 1; i >= 0; i--) {
    delta = stirling[i]! * Math.expm1(-(2 * i + 1) * ratio) + delta / (b * b)
  }
  return shift + h * Math.log(b) + (b + h - 0.5) * ratio - h + delta / b
}

export function logBeta(a: number, b: number): number {
  if (a > b) return logBeta(b, a)
  if (a === 1) return -Math.log(b)
  if (a < 0.01) return logGamma(a) - logGammaIncrement(b, a)
  if (b < 10) return logGamma(a) + logGamma(b) - logGamma(a + b)
  const adjust = correction(b) - correction(a + b)
  if (a < 10) return logGamma(a) - a * Math.log(b) + a - (a + b - 0.5) * Math.log1p(a / b) + adjust
  return -(a - 0.5) * Math.log1p(b / a) - b * Math.log1p(a / b) +
    logSqrt2Pi - 0.5 * Math.log(b) + correction(a) + adjust
}

// log(1 + x) - x, retaining its quadratic term near the mean.
export function log1pmx(x: number): number {
  if (Math.abs(x) > 0.125) return Math.log1p(x) - x
  let term = -x * x / 2, sum = term
  for (let k = 3; k < 24; k++) {
    term *= -x * (k - 1) / k
    sum += term
    if (Math.abs(term) <= Math.abs(sum) * eps) break
  }
  return sum
}

// log(z) - ψ(z), using the digamma recurrence up to 10 and the derivative
// of the Stirling expansion afterwards. DLMF 5.5.2 and 5.11.2.
export function digammaGap(z: number): number {
  let gap = 0
  while (z < 10) {
    gap -= log1pmx(1 / z)
    z++
  }
  const square = 1 / (z * z)
  let terms = 0
  for (let i = stirling.length - 1; i >= 0; i--) terms = (2 * i + 1) * stirling[i]! + square * terms
  return gap + 0.5 / z + square * terms
}

// log(x^a exp(-x) / Gamma(a))
export function logGammaKernel(a: number, x: number): number {
  if (x === 0 || x === Infinity) return -Infinity
  if (a >= 10 && Math.abs(x - a) < a / 2) {
    return a * log1pmx((x - a) / a) + 0.5 * Math.log(a) - logSqrt2Pi - correction(a)
  }
  return a * Math.log(x) - x - logGamma(a)
}

// log(x^a (1-x)^b / B(a,b)). A separate complement preserves small tails
// when the ratio x rounds to 1 (e.g. t² / (df + t²) for a large t).
export function logBetaKernel(a: number, b: number, x: number, y = 1 - x): number {
  if (a >= 10 && b >= 10) {
    const n = a + b
    const delta = x <= y ? n * x - a : b - n * y
    if (Math.abs(delta) < Math.min(a, b) / 2) {
      return a * log1pmx(delta / a) + b * log1pmx(-delta / b) +
        0.5 * Math.log(a * b / n) - logSqrt2Pi + correction(n) - correction(a) - correction(b)
    }
  }
  return a * (x < 0.5 ? Math.log(x) : Math.log1p(-y)) +
    b * (y < 0.5 ? Math.log(y) : Math.log1p(-x)) - logBeta(a, b)
}

const guard = (x: number) => Math.abs(x) < 1e-280 ? (x < 0 ? -1e-280 : 1e-280) : x
const tail = (log: number, complement: boolean) =>
  complement ? Math.max(0, -Math.expm1(log)) : Math.min(1, Math.exp(log))

/** Regularized lower incomplete gamma P(a,x), or Q(a,x) for upper=true. */
export function gammaRatio(a: number, x: number, upper = false): number {
  if (Number.isNaN(x)) return NaN
  if (x <= 0) return upper ? 1 : 0
  if (x === Infinity) return upper ? 0 : 1
  if (a === 1) return upper ? Math.exp(-x) : -Math.expm1(-x)
  if (a < 0.01 && x < 1.1) {
    let term = 1, series = 0
    for (let k = 1; k < 64; k++) {
      term *= -x / k
      series += term / (a + k)
      if (Math.abs(term) <= eps * Math.abs(series)) break
    }
    return tail(a * Math.log(x) - logGamma1p(a) + Math.log1p(a * series), upper)
  }
  if (x < a + 1) {
    let sum = 1, term = 1
    for (let k = 1; k <= limit; k++) {
      term *= x / (a + k)
      sum += term
      if (term <= eps * sum) {
        const log = a < 1 ? a * Math.log(x) - x - logGamma(a + 1) : logGammaKernel(a, x) - Math.log(a)
        return tail(log + Math.log(sum), upper)
      }
    }
  } else {
    let b = x - a + 1, c = 1e280, d = 1 / b, h = d
    for (let k = 1; k <= limit; k++) {
      const t = k * (a - k)
      b += 2
      d = 1 / guard(b + t * d)
      c = guard(b + t / c)
      const delta = c * d
      h *= delta
      if (Math.abs(delta - 1) <= eps) return tail(logGammaKernel(a, x) + Math.log(h), !upper)
    }
  }
  return NaN
}

// A rescaled input may underflow even though the lower tail is substantial.
// In that range exp(-x) and the series factor both round to one.
export function scaledGammaRatio(a: number, rate: number, x: number, upper = false): number {
  const scaled = rate * x
  if (x > 0 && scaled < 1e-300) {
    const normalization = a < 0.01 ? logGamma1p(a) : logGamma(a + 1)
    return tail(a * (Math.log(rate) + Math.log(x)) - normalization, upper)
  }
  return gammaRatio(a, scaled, upper)
}

// Evaluate the continued fraction in pairs of terms using modified Lentz.
function betaFraction(a: number, b: number, x: number): number {
  let c = 1, d = 1 / guard(1 - (a + b) * x / (a + 1)), h = d
  for (let m = 1; m <= limit; m++) {
    const z = a + 2 * m
    const even = m * (b - m) * x / ((z - 1) * z)
    d = 1 / guard(1 + even * d)
    c = guard(1 + even / c)
    h *= d * c
    const odd = -(a + m) * (a + b + m) * x / (z * (z + 1))
    d = 1 / guard(1 + odd * d)
    c = guard(1 + odd / c)
    const delta = d * c
    h *= delta
    if (Math.abs(delta - 1) <= eps) return h
  }
  return NaN
}

// Hypergeometric series for I_x(a,b). In this branch a is small and
// b*x <= 1+a. Compute the correction to 1 without summing it into 1.
function smallShapeBeta(a: number, b: number, x: number, upper: boolean) {
  let term = 1, series = 0
  for (let k = 1; k <= 128; k++) {
    term *= (k - b) * x / k
    series += term / (a + k)
    if (Math.abs(term) <= eps * Math.abs(series)) break
  }
  return tail(a * Math.log(x) + logGammaIncrement(b, a) - logGamma1p(a) + Math.log1p(a * series), upper)
}

export function betaRatio(a: number, b: number, x: number, upper = false, y = 1 - x): number {
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN
  if (x <= 0) return upper ? 1 : 0
  if (y <= 0) return upper ? 0 : 1
  if (a === 1 && b === 1) return upper ? y : x
  if (a === b && x === y) return 0.5
  if (a === 1) return tail(b * (x < 0.5 ? Math.log1p(-x) : Math.log(y)), !upper)
  if (b === 1) return tail(a * (x < 0.5 ? Math.log(x) : Math.log1p(-y)), upper)
  const left = (b + 1) * x <= (a + 1) * y
  if (left && a < 0.01) return smallShapeBeta(a, b, x, upper)
  if (!left && b < 0.01) return smallShapeBeta(b, a, y, !upper)
  const log = logBetaKernel(a, b, x, y)
  return left
    ? tail(log + Math.log(betaFraction(a, b, x) / a), upper)
    : tail(log + Math.log(betaFraction(b, a, y) / b), !upper)
}

export const normalTail = (z: number) => 0.5 * gammaRatio(0.5, z * z / 2, true)
export const normalCdf = (z: number) => z < 0 ? normalTail(-z) : 1 - normalTail(z)
export function tTail(df: number, t: number): number {
  if (Math.abs(t) > 1e145) {
    // At this scale all higher-order terms of the incomplete beta vanish.
    // Forming t² first would turn a representable heavy tail into zero.
    return Math.exp(df * (0.5 * Math.log(df) - Math.log(Math.abs(t))) - Math.log(df) - logBeta(df / 2, 0.5))
  }
  const square = t * t
  return 0.5 * betaRatio(df / 2, 0.5, df / (df + square), false, square / (df + square))
}
export const tCdf = (df: number, t: number) => t < 0 ? tTail(df, -t) : 1 - tTail(df, t)

export function fRatio(d1: number, d2: number, x: number, upper: boolean): number {
  if (x <= 0) return upper ? 1 : 0
  if (x === Infinity) return upper ? 0 : 1
  const ratio = d1 / d2 * x
  if (ratio > 1e300 || ratio < 1e-300) {
    // I_z(a,b) ~ z^a / (a B(a,b)) as z tends to zero. Swap tails
    // before forming a ratio that could overflow in a heavy-tailed law.
    const left = ratio < 1
    const a = (left ? d1 : d2) / 2, b = (left ? d2 : d1) / 2
    const logZ = Math.log(a / b) + (left ? 1 : -1) * Math.log(x)
    const offset = a < 0.01 ? logGammaIncrement(b, a) - logGamma1p(a) : -Math.log(a) - logBeta(a, b)
    return tail(a * logZ + offset, left ? upper : !upper)
  }
  return betaRatio(d1 / 2, d2 / 2, ratio / (1 + ratio), upper, 1 / (1 + ratio))
}

/** Invert a monotone test on the nonnegative doubles. Binary search on
 * exponents first keeps tiny probabilities and heavy tails inexpensive. */
export function positiveInverse(reached: (x: number) => boolean, max = Infinity): number {
  let lo = 0, hi = max
  let a = -1074, b = max === Infinity ? 1023 : Math.ceil(Math.log2(max))
  while (a <= b) {
    const mid = Math.floor((a + b) / 2)
    const x = 2 ** mid
    if (reached(x)) { hi = x; b = mid - 1 }
    else { lo = x; a = mid + 1 }
  }
  if (hi === Infinity) {
    if (!reached(Number.MAX_VALUE)) return Infinity
    hi = Number.MAX_VALUE
  }
  for (let i = 0; i < 54; i++) {
    const x = lo + (hi - lo) / 2
    if (x === lo || x === hi) break
    if (reached(x)) hi = x
    else lo = x
  }
  return hi
}

function symmetricInverse(tail: (x: number) => number, p: number): number {
  if (p === 0.5) return 0
  if (p === 0 || p === 1) return p === 0 ? -Infinity : Infinity
  const q = Math.min(p, 1 - p)
  return (p < 0.5 ? -1 : 1) * positiveInverse(x => tail(x) <= q)
}

export const normalQuantile = (p: number) => symmetricInverse(normalTail, p)
export const tQuantile = (df: number, p: number) => symmetricInverse(x => tTail(df, x), p)
export function betaQuantile(a: number, b: number, p: number, upper = false): number {
  if (p === 0 || p === 1) return upper ? 1 - p : p
  const q = Math.min(p, 1 - p)
  return (p > 0.5) !== upper
    ? positiveInverse(x => betaRatio(a, b, x, true) <= q, 1)
    : positiveInverse(x => betaRatio(a, b, x) >= q, 1)
}
