import type { Executor, Frame, FrameError } from "@foldy/frame"
import { Effect } from "effect"
import { dual } from "effect/Function"
import { calculation, fail, finite, probability, result, StatsError } from "./error.ts"
import { type Design, type Family, type ModelOptions, training } from "./internal/design.ts"
import { type Alternative, type ConfidenceInterval, type ConfidenceOptions, confidenceOptions, interval, pValue } from "./internal/inference.ts"
import { irls } from "./internal/irls.ts"
import { center, dot } from "./internal/numbers.ts"
import { type Columns, fitted, hc3, leastSquares, quadratic } from "./internal/qr.ts"
import type { Analysis, SampleSize, Selector } from "./internal/sample.ts"
import { fRatio, normalCdf, normalQuantile, tCdf, tQuantile } from "./internal/special.ts"

export interface OlsOptions<A extends object, K extends string> extends ModelOptions<A, K> {
  readonly response: Selector<A, number>
  /** Classical homoskedastic errors or leverage-adjusted HC3. Both use a t reference. */
  readonly covariance?: "classical" | "HC3"
}
export type GlmFamily = Exclude<Family, "gaussian">
export type GlmOptions<A extends object, K extends string, F extends GlmFamily = GlmFamily> = ModelOptions<A, K> & {
  readonly family: F
  readonly maxIterations?: number
  readonly tolerance?: number
} & (
  | { readonly family: "binomial"; readonly response: Selector<A, number | boolean>; readonly exposure?: never }
  | {
    readonly family: "poisson"
    readonly response: Selector<A, number>
    /** Positive observation time or population at risk. Adds log(exposure) with a fixed coefficient of one. */
    readonly exposure?: Selector<A, number>
  }
)

export interface Coefficient {
  readonly estimate: number
  readonly standardError: number
  /** Null if the estimated standard error is zero. */
  readonly statistic: number | null
  readonly pValue: number | null
  readonly confidenceInterval: ConfidenceInterval
}

export const model = Symbol("Stats.RegressionFit")
declare const modelInput: unique symbol
interface Parameters<K extends string> extends Pick<Design<K>, "features" | "expressions" | "exposureExpression" | "intercept" | "confidence"> {
  readonly beta: readonly number[]
  readonly covariance: Columns
  readonly unit: number
  readonly residualVariance: number | null
}

export interface RegressionFit<in out A extends object, K extends string> extends SampleSize {
  readonly family: Family
  readonly coefficients: Readonly<Record<K, Coefficient>>
  readonly intercept: Coefficient | null
  readonly dfResidual: number
  readonly logLikelihood: number | null
  readonly aic: number | null
  readonly bic: number | null
  readonly [modelInput]?: (row: A) => A
  readonly [model]: Parameters<K>
}

export interface OlsFit<in out A extends object, K extends string> extends RegressionFit<A, K> {
  readonly family: "gaussian"
  readonly covariance: "classical" | "HC3"
  readonly residualStdError: number
  readonly residualSumSquares: number
  readonly rSquared: number | null
  readonly adjustedRSquared: number | null
  /** Classical overall F test, unavailable for HC3 or zero residual variance. */
  readonly fStatistic: number | null
  readonly fPValue: number | null
}

export interface GlmFit<in out A extends object, K extends string, F extends GlmFamily = GlmFamily> extends RegressionFit<A, K> {
  readonly family: F
  readonly hasExposure: boolean
  readonly iterations: number
  readonly deviance: number
  readonly nullDeviance: number
  readonly pearsonChiSquare: number
  readonly logLikelihood: number
  readonly aic: number
  readonly bic: number
}

export const criticalValue = (df: number | null, tail: number) => df === null ? -normalQuantile(tail) : -tQuantile(df, tail)

// Transform an original-unit contrast into the normalized coordinates used
// for the solve. This keeps inference on the actual, pivoted fit.
function coordinate<K extends string>(
  params: Parameters<K>, weights: Readonly<Partial<Record<K, number>>> | undefined, intercept: number,
) {
  const values = params.intercept ? [intercept] : []
  for (const { name, unit, origin, offset, scale } of params.features) {
    const weight = weights && Object.hasOwn(weights, name) ? finite(weights[name]!, name) : 0
    values.push((weight / unit - intercept * (origin + offset)) / scale)
  }
  return values
}

function coefficient<K extends string>(
  params: Parameters<K>, vector: number[], df: number | null, level: number, critical: number,
  nullValue = 0, alternative: Alternative = "two-sided",
): Coefficient {
  const estimate = result(dot(params.beta, vector) * params.unit, "Estimate")
  const standardError = result(Math.sqrt(quadratic(params.covariance, vector)) * params.unit, "Standard error")
  const statistic = standardError === 0 ? null : (estimate - nullValue) / standardError
  return Object.freeze({
    estimate, standardError, statistic,
    pValue: statistic === null ? null : pValue(statistic, alternative, df === null ? normalCdf : x => tCdf(df, x)),
    confidenceInterval: Object.freeze(interval(estimate, critical * standardError, level, alternative)),
  })
}

function report<K extends string>(
  design: Design<K>, beta: number[], covariance: number[][], unit: number, residualVariance: number | null, logLikelihood: number | null,
) {
  const { n, dropped, confidence, features, expressions, intercept } = design
  const p = beta.length, dfResidual = n - p
  const df = residualVariance === null ? null : dfResidual
  const critical = criticalValue(df, (1 - confidence) / 2)
  const params = Object.freeze({
    features, expressions, exposureExpression: design.exposureExpression, intercept, confidence, unit, residualVariance,
    beta: Object.freeze(beta),
    covariance: Object.freeze(covariance.map(row => Object.freeze(row))),
  })
  const coefficients = Object.create(null) as Record<K, Coefficient>
  for (const { name } of features) {
    const basis = { [name]: 1 } as Readonly<Partial<Record<K, number>>>
    coefficients[name] = coefficient(params, coordinate(params, basis, 0), df, confidence, critical)
  }
  return {
    n, dropped, coefficients: Object.freeze(coefficients), dfResidual, logLikelihood,
    intercept: intercept ? coefficient(params, coordinate(params, undefined, 1), df, confidence, critical) : null,
    aic: logLikelihood === null ? null : 2 * p - 2 * logLikelihood,
    bic: logLikelihood === null ? null : Math.log(n) * p - 2 * logLikelihood,
    [model]: params,
  }
}

export function linear<K extends string>(design: Design<K>, covariance: "classical" | "HC3") {
  const { x, y, n, intercept } = design
  const { unit, origin, offset, centered } = center(y, intercept)
  const { beta, bread } = leastSquares(x, centered)
  const prediction = fitted(x, beta)
  const residuals = centered.map((y, i) => y - prediction[i]!)
  const dfResidual = n - x.length
  const dfModel = design.features.length
  const ssTotal = dot(centered, centered)
  let ssResidual = dot(residuals, residuals)
  // A line through exact observations can still leave a few ulps after QR.
  // Do not turn that rounding noise into a finite likelihood or an F test.
  // Use the centered response norm so adding a large origin changes nothing.
  if (ssResidual <= (8 * Number.EPSILON * x.length) ** 2 * ssTotal) {
    residuals.fill(0)
    ssResidual = 0
  }
  const residualVariance = ssResidual / dfResidual
  const cov = covariance === "HC3" ? hc3(x, bread, residuals) : bread.map(row => row.map(b => b * residualVariance))
  const rSquared = ssTotal === 0 ? null : 1 - ssResidual / ssTotal
  const adjustedRSquared = rSquared === null ? null : 1 - (1 - rSquared) * (n - Number(intercept)) / dfResidual
  const fStatistic = covariance === "HC3" || residualVariance === 0 ? null
    : Math.max(0, ssTotal - ssResidual) / dfModel / residualVariance
  const logLikelihood = ssResidual === 0 ? null
    : -n / 2 * (Math.log(2 * Math.PI) + 1 + Math.log(ssResidual / n) + 2 * Math.log(unit))
  if (intercept) beta[0] = beta[0]! + origin + offset
  const fit = Object.freeze({
    ...report(design, beta, cov, unit, residualVariance, logLikelihood),
    family: "gaussian" as const, covariance, rSquared, adjustedRSquared, fStatistic,
    fPValue: fStatistic === null ? null : fRatio(dfModel, dfResidual, fStatistic, true),
    residualStdError: result(Math.sqrt(residualVariance) * unit, "Residual standard error"),
    residualSumSquares: result(ssResidual * unit * unit, "Residual sum of squares"),
  })
  return { fit, bread, residuals, residualVariance, unit }
}

export function covarianceOf(value: OlsOptions<object, string>["covariance"] = "classical") {
  if (value !== "classical" && value !== "HC3") fail("InvalidArgument", "Unknown OLS covariance")
  return value
}

export const ols: {
  <A extends object, const K extends string>(options: OlsOptions<A, K>):
    <E, R>(input: Frame<A, E, R>) => Analysis<OlsFit<A, K>, E, R>
  <A extends object, E, R, const K extends string>(input: Frame<A, E, R>, options: OlsOptions<NoInfer<A>, K>):
    Analysis<OlsFit<A, K>, E, R>
} = dual(2, Effect.fn("Stats.ols")(function*<A extends object, E, R, K extends string>(
  input: Frame<A, E, R>, options: OlsOptions<A, K>,
): Effect.fn.Return<OlsFit<A, K>, E | FrameError | StatsError, R | Executor> {
  const covariance = yield* calculation(() => covarianceOf(options?.covariance))
  const design = yield* training(input, "gaussian", options)
  return yield* calculation(() => linear(design, covariance).fit)
}))

export const glm: {
  <A extends object, const K extends string, F extends GlmFamily>(options: GlmOptions<A, K, F>):
    <E, R>(input: Frame<A, E, R>) => Analysis<GlmFit<A, K, F>, E, R>
  <A extends object, E, R, const K extends string, F extends GlmFamily>(input: Frame<A, E, R>, options: GlmOptions<NoInfer<A>, K, F>):
    Analysis<GlmFit<A, K, F>, E, R>
} = dual(2, Effect.fn("Stats.glm")(function*<A extends object, E, R, K extends string>(
  input: Frame<A, E, R>, options: GlmOptions<A, K>,
): Effect.fn.Return<GlmFit<A, K>, E | FrameError | StatsError, R | Executor> {
  const { family, maxIterations, tolerance } = yield* calculation(() => {
    const { family, maxIterations = 100, tolerance = 1e-10 } = options ?? {}
    if (family !== "binomial" && family !== "poisson") fail("InvalidArgument", 'family must be "binomial" or "poisson"')
    if (!Number.isSafeInteger(maxIterations) || maxIterations < 1) fail("InvalidArgument", "maxIterations must be a positive safe integer")
    probability(tolerance, "tolerance", true)
    return { family, maxIterations, tolerance }
  })
  const design = yield* training(input, family, options)
  const { beta, covariance, logLikelihood, ...metrics } = yield* irls(design, family, maxIterations, tolerance)
  return yield* calculation(() => Object.freeze({
    ...report(design, beta, covariance, 1, null, logLikelihood), ...metrics, family, hasExposure: !!design.exposure, logLikelihood,
    aic: 2 * beta.length - 2 * logLikelihood, bic: Math.log(design.n) * beta.length - 2 * logLikelihood,
  }))
}))

export interface Constraint<K extends string> {
  readonly weights: Readonly<Partial<Record<K, number>>>
  readonly intercept?: number
  readonly nullValue?: number
}

export type ContrastOptions<K extends string> = Constraint<K> & ConfidenceOptions

export function constraint<A extends object, K extends string>(fit: RegressionFit<A, K>, options: Constraint<K>) {
  const params = fit[model]
  const { weights, intercept = 0, nullValue = 0 } = options ?? {}
  finite(nullValue, "nullValue")
  finite(intercept, "intercept")
  if (intercept !== 0 && !params.intercept) fail("InvalidArgument", "The model has no intercept")
  if (!weights || typeof weights !== "object" || Array.isArray(weights) ||
    Object.keys(weights).some(name => !Object.hasOwn(fit.coefficients, name))) {
    fail("InvalidArgument", "Contrast weights must use fitted predictor names")
  }
  const vector = coordinate(params, weights, intercept)
  if (!vector.some(x => x !== 0)) fail("InvalidArgument", "At least one contrast weight must be nonzero")
  return { vector, nullValue }
}

/** Test a linear contrast on the model's link scale. Omitted weights are zero. */
export function contrast<A extends object, K extends string>(fit: RegressionFit<A, K>, options: ContrastOptions<NoInfer<K>>) {
  return calculation(() => {
    const params = fit[model]
    const { vector, nullValue } = constraint(fit, options)
    const { confidence = params.confidence, alternative } = options
    const settings = confidenceOptions({ confidence, ...(alternative === undefined ? {} : { alternative }) })
    const df = fit.family === "gaussian" ? fit.dfResidual : null
    return coefficient(params, vector, df, settings.level, criticalValue(df, settings.tail), nullValue, settings.alternative)
  })
}
