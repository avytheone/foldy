import { Effect } from "effect"
import { calculation, fail, result, StatsError } from "../error.ts"
import { type Design, logistic } from "./design.ts"
import { moments, sum } from "./numbers.ts"
import { fitted, leastSquares } from "./qr.ts"
import { log1pmx, logGammaKernel } from "./special.ts"

type Family = "binomial" | "poisson"

function log1pExp(x: number) {
  return x > 0 ? x + Math.log1p(Math.exp(-x)) : Math.log1p(Math.exp(x))
}

// Work relative to the saturated model. The Poisson likelihood can be
// enormous even when the change in deviance is still informative.
function relativeLikelihood(family: Family, y: readonly number[], eta: readonly number[]) {
  return sum(y.length, i => {
    const e = eta[i]!, observed = y[i]!
    if (family === "binomial") return -log1pExp(observed ? -e : e)
    const mu = Math.exp(e)
    if (observed === 0) return -mu
    const relative = (mu - observed) / observed
    return Math.abs(relative) < 0.5
      ? observed * log1pmx(relative)
      : observed * (e - Math.log(observed)) + (observed - mu)
  })
}

function update({ x, y }: Design<string>, family: Family, eta: number[]) {
  const weights: number[] = [], residuals: number[] = []
  let separated = family === "binomial", strict = false
  for (let i = 0; i < y.length; i++) {
    const value = y[i]!, e = eta[i]!
    if (family === "binomial") {
      const signed = value ? e : -e
      if (signed < 0) separated = false
      if (signed > 0) strict = true
      const w = Math.exp(-Math.abs(e) / 2) / (1 + Math.exp(-Math.abs(e)))
      weights.push(w)
      residuals.push((value ? logistic(-e) : -logistic(e)) / w)
    } else {
      const mu = Math.exp(e)
      const w = Math.sqrt(mu)
      weights.push(w)
      residuals.push(value === 0 ? -w : (value - mu) / w)
    }
  }
  if (separated && strict) fail("NoConvergence", "Complete or quasi-complete separation in binomial regression")
  if (residuals.some(x => !Number.isFinite(x))) fail("NoConvergence", "IRLS weights reached the numeric limit")
  const weighted = x.map(column => column.map((value, i) => value * weights[i]!))
  const { beta: step, bread: covariance } = leastSquares(weighted, residuals)
  return { step, covariance, residuals }
}

export const irls = Effect.fnUntraced(function*(
  design: Design<string>, family: Family, maxIterations: number, tolerance: number,
) {
  const { x, y, n, intercept, exposure } = design
  const mean = moments(y).mean()!
  if (intercept && (mean === 0 || (family === "binomial" && mean === 1))) {
    return yield* new StatsError({ reason: "ConstantSample", message: "The response has no finite intercept estimate" })
  }
  let beta = x.map(() => 0)
  // A fixed exposure adds log(time) with coefficient one. Use the pooled
  // rate for the intercept-only comparison and the initial IRLS iterate.
  const offset = exposure?.map(Math.log)
  const baseline = family === "binomial"
    ? Math.log(mean) - Math.log1p(-mean)
    : Math.log(mean) - (exposure ? Math.log(moments(exposure).mean()!) : 0)
  const withOffset = (linear: number[]) => offset ? linear.map((e, i) => e + offset[i]!) : linear
  if (intercept) beta[0] = baseline
  let eta = withOffset(fitted(x, beta))
  let current = relativeLikelihood(family, y, eta)
  for (let iteration = 1; iteration <= maxIterations; iteration++) {
    if (iteration > 1) yield* Effect.yieldNow
    const { step, covariance, residuals } = yield* calculation(() => update(design, family, eta))
    // At convergence the covariance and the likelihood must refer to the
    // same coefficients. Check the step before applying another update.
    if (step.every((d, j) => Math.abs(d) <= tolerance * (1 + Math.abs(beta[j]!)))) {
      return yield* calculation(() => {
        const saturated = family === "binomial" ? 0 : sum(n, i => y[i] === 0 ? 0 : logGammaKernel(y[i]!, y[i]!) - Math.log(y[i]!))
        const nullLikelihood = relativeLikelihood(family, y, withOffset(Array<number>(n).fill(baseline)))
        return {
          beta, covariance, iterations: iteration, logLikelihood: result(current + saturated, "Log likelihood"),
          deviance: Math.max(0, -2 * current),
          nullDeviance: result(Math.max(0, -2 * nullLikelihood), "Null deviance"),
          pearsonChiSquare: result(sum(n, i => residuals[i]! ** 2), "Pearson chi-square"),
        }
      })
    }
    let accepted = false
    for (let fraction = 1; fraction >= 2 ** -32; fraction /= 2) {
      const candidate = beta.map((b, j) => b + fraction * step[j]!)
      const linear = withOffset(fitted(x, candidate))
      const improved = relativeLikelihood(family, y, linear)
      if (!Number.isFinite(improved) || improved < current - 1e-14 * (1 + Math.abs(current))) continue
      beta = candidate
      eta = linear
      current = improved
      accepted = true
      break
    }
    if (!accepted) return yield* new StatsError({ reason: "NoConvergence", message: "No finite improving IRLS step" })
  }
  return yield* new StatsError({ reason: "NoConvergence", message: `IRLS did not converge in ${maxIterations} iterations` })
})
