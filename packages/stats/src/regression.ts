import type { Frame } from "@foldy/frame"
import { Effect } from "effect"
import { dual } from "effect/Function"
import { calculation, fail, finite, probability, result, StatsError } from "./error.ts"
import { type Design, type Family, type ModelOptions, training } from "./internal/design.ts"
import { type Alternative, type ConfidenceInterval, type ConfidenceOptions, confidenceOptions, interval, pValue } from "./internal/inference.ts"
import { irls } from "./internal/irls.ts"
import { center, dot } from "./internal/numbers.ts"
import { type Columns, fitted, hc3, leastSquares, quadratic } from "./internal/qr.ts"
import type { FieldRow, Focus, Measures, Selector, WithFields } from "./internal/columns.ts"
import type { Analysis, SampleSize } from "./internal/sample.ts"
import { fRatio, normalCdf, normalQuantile, tCdf, tQuantile } from "./internal/special.ts"

export interface OlsOptions<A extends object, K extends string> extends ModelOptions<A, K> {
  readonly response: Selector<A, number>
  /** Classical homoskedastic errors or leverage-adjusted HC3. Both use a t reference. */
  readonly covariance?: "classical" | "HC3"
}
export type GlmFamily = Exclude<Family, "gaussian">
type GlmSettings<F extends GlmFamily> = {
  readonly family: F
  readonly maxIterations?: number
  readonly tolerance?: number
}
type Outcome<A extends object> = {
  readonly binomial: { readonly family: "binomial"; readonly response: Selector<A, number | boolean>; readonly exposure?: never }
  readonly poisson: {
    readonly family: "poisson"
    readonly response: Selector<A, number>
    /** Positive observation time or population at risk. Adds log(exposure) with a fixed coefficient of one. */
    readonly exposure?: Selector<A, number>
  }
}

export type GlmOptions<A extends object, K extends string, F extends GlmFamily = GlmFamily> =
  ModelOptions<A, K> & GlmSettings<F> & Outcome<A>[F]
// Keep the family and predictor keys available for inference before distributing the outcome union.
type GlmInput<A extends object, K extends string, F extends GlmFamily = GlmFamily> =
  WithFields<ModelOptions<A, K>> & GlmSettings<F> & WithFields<Outcome<A>[F]>
// An already typed generic options object must also preserve its unresolved family.
type GlmArgument<A extends object, K extends string, F extends GlmFamily> =
  GlmOptions<A, K, F> | WithFields<GlmOptions<A, K, F>>

export type OlsFields<V, P> = Omit<OlsOptions<object, string>, "response" | "predictors"> & {
  readonly response: V
  readonly predictors: P
}

type GlmFields<F extends GlmFamily, V, P, X> = Omit<ModelOptions<object, string>, "predictors"> & GlmSettings<F> & {
  readonly response: V
  readonly predictors: P
  readonly exposure?: [F] extends ["poisson"] ? X : never
}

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
type Layout<K extends string> = Pick<Design<K>, "features" | "expressions" | "exposureExpression" | "intercept" | "confidence">
type Summary<K extends string> = Layout<K> & SampleSize
interface Parameters<K extends string> extends Layout<K> {
  readonly beta: readonly number[]
  readonly covariance: Columns
  readonly unit: number
  readonly residualVariance: number | null
  readonly squares: { readonly residual: number; readonly total: number } | null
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
  design: Summary<K>, beta: readonly number[], covariance: Columns, unit: number, squares: Parameters<K>["squares"],
) {
  const { n, dropped, confidence, features, expressions, intercept } = design
  const p = beta.length, dfResidual = n - p
  const df = squares === null ? null : dfResidual
  const critical = criticalValue(df, (1 - confidence) / 2)
  const params = Object.freeze({
    features, expressions, exposureExpression: design.exposureExpression, intercept, confidence, unit, squares,
    residualVariance: squares === null ? null : squares.residual / dfResidual,
    beta: Object.freeze(beta),
    covariance: Object.freeze(covariance.map(row => Object.freeze(row))),
  })
  const coefficients = Object.create(null) as Record<K, Coefficient>
  for (const { name } of features) {
    const basis = { [name]: 1 } as Readonly<Partial<Record<K, number>>>
    coefficients[name] = coefficient(params, coordinate(params, basis, 0), df, confidence, critical)
  }
  return {
    n, dropped, coefficients: Object.freeze(coefficients), dfResidual,
    intercept: intercept ? coefficient(params, coordinate(params, undefined, 1), df, confidence, critical) : null,
    [model]: params,
  }
}

function criteria(n: number, p: number, logLikelihood: number) {
  return {
    aic: result(2 * p - 2 * logLikelihood, "AIC"),
    bic: result(Math.log(n) * p - 2 * logLikelihood, "BIC"),
  }
}

export function linear<K extends string>(design: Design<K>, covariance: "classical" | "HC3") {
  const { x, y, n, intercept } = design
  const { unit, origin, offset, centered } = center(y, intercept)
  const { beta, bread } = leastSquares(x, centered)
  const prediction = fitted(x, beta)
  const residuals = centered.map((y, i) => y - prediction[i]!)
  const dfResidual = n - x.length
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
  if (intercept) beta[0] = beta[0]! + origin + offset
  const fit = olsReport(design, covariance, beta, cov, unit, ssResidual, ssTotal)
  return { fit, bread, residuals, residualVariance, unit }
}

// Fitting and restoring a snapshot derive the entire report from the same
// normalized parameters. No training rows or rounded coefficients are needed.
export function olsReport<K extends string>(
  design: Summary<K>, covariance: "classical" | "HC3", beta: readonly number[], cov: Columns,
  unit: number, ssResidual: number, ssTotal: number,
) {
  const { n, intercept } = design
  const dfResidual = n - beta.length, dfModel = design.features.length
  const residualVariance = ssResidual / dfResidual
  const squares = Object.freeze({ residual: ssResidual, total: ssTotal })
  const rSquared = ssTotal === 0 ? null : 1 - ssResidual / ssTotal
  const adjustedRSquared = rSquared === null ? null : 1 - (1 - rSquared) * (n - Number(intercept)) / dfResidual
  const fStatistic = covariance === "HC3" || residualVariance === 0 ? null
    : Math.max(0, ssTotal - ssResidual) / dfModel / residualVariance
  const logLikelihood = ssResidual === 0 ? null
    : result(-n / 2 * (Math.log(2 * Math.PI) + 1 + Math.log(ssResidual / n) + 2 * Math.log(unit)), "Log likelihood")
  return Object.freeze({
    ...report(design, beta, cov, unit, squares), logLikelihood,
    ...(logLikelihood === null ? { aic: null, bic: null } : criteria(n, beta.length, logLikelihood)),
    family: "gaussian" as const, covariance, rSquared, adjustedRSquared, fStatistic,
    fPValue: fStatistic === null ? null : fRatio(dfModel, dfResidual, fStatistic, true),
    residualStdError: result(Math.sqrt(residualVariance) * unit, "Residual standard error"),
    residualSumSquares: result(ssResidual * unit * unit, "Residual sum of squares"),
  })
}

export function covarianceOf(value: OlsOptions<object, string>["covariance"] = "classical") {
  if (value !== "classical" && value !== "HC3") fail("InvalidArgument", "Unknown OLS covariance")
  return value
}

export const ols: {
  <A extends object, const K extends string>(options: WithFields<OlsOptions<A, K>>):
    <E, R>(input: Frame<A, E, R>) => Analysis<OlsFit<A, K>, E, R>
  <V extends Focus<number | null>, const P extends Measures>(options: OlsFields<V, P>):
    <A extends FieldRow<V | P[keyof P]>, E, R>(input: Frame<A, E, R>) => Analysis<OlsFit<A, keyof P & string>, E, R>
  <A extends object, E, R, const K extends string>(input: Frame<A, E, R>, options: WithFields<OlsOptions<NoInfer<A>, K>>):
    Analysis<OlsFit<A, K>, E, R>
} = dual(2, Effect.fn("Stats.ols")(function*<A extends object, E, R, K extends string>(
  input: Frame<A, E, R>, options: WithFields<OlsOptions<A, K>>,
): Effect.fn.Return<OlsFit<A, K>, E | Frame.Failure | StatsError, R | Frame.Executor> {
  const covariance = yield* calculation(() => covarianceOf(options?.covariance))
  const design = yield* training(input, "gaussian", options)
  return yield* calculation(() => linear(design, covariance).fit)
}))

export const glm: {
  <A extends object, const K extends string, F extends GlmFamily>(options: GlmInput<A, K, F>):
    <E, R>(input: Frame<A, E, R>) => Analysis<GlmFit<A, K, F>, E, R>
  <A extends object, E, R, const K extends string, F extends GlmFamily>(input: Frame<A, E, R>, options: GlmInput<NoInfer<A>, K, F>):
    Analysis<GlmFit<A, K, F>, E, R>
  <A extends object, const K extends string, F extends GlmFamily>(options: GlmArgument<A, K, F>):
    <E, R>(input: Frame<A, E, R>) => Analysis<GlmFit<A, K, F>, E, R>
  <F extends GlmFamily, V extends Focus<number | null | (NoInfer<F> extends "binomial" ? boolean : never)>,
    const P extends Measures, X extends Focus<number | null> = never>(options: GlmFields<F, V, P, X>):
    <A extends FieldRow<V | P[keyof P] | X>, E, R>(input: Frame<A, E, R>) => Analysis<GlmFit<A, keyof P & string, F>, E, R>
  <A extends object, E, R, const K extends string, F extends GlmFamily>(input: Frame<A, E, R>, options: GlmArgument<NoInfer<A>, K, F>):
    Analysis<GlmFit<A, K, F>, E, R>
} = dual(2, Effect.fn("Stats.glm")(function*<A extends object, E, R, K extends string>(
  input: Frame<A, E, R>, options: GlmInput<A, K>,
): Effect.fn.Return<GlmFit<A, K>, E | Frame.Failure | StatsError, R | Frame.Executor> {
  const settings = yield* calculation(() => glmSettings(options))
  const design = yield* training(input, settings.family, options)
  return yield* generalized(design, settings)
}))

export function glmSettings<F extends GlmFamily>(options: {
  readonly family: F; readonly maxIterations?: number; readonly tolerance?: number
}) {
  const { family, maxIterations = 100, tolerance = 1e-10 } = options ?? {}
  if (family !== "binomial" && family !== "poisson") fail("InvalidArgument", 'family must be "binomial" or "poisson"')
  if (!Number.isSafeInteger(maxIterations) || maxIterations < 1) fail("InvalidArgument", "maxIterations must be a positive safe integer")
  probability(tolerance, "tolerance", true)
  return { family, maxIterations, tolerance }
}

export const generalized = Effect.fnUntraced(function*<K extends string, F extends GlmFamily>(
  design: Design<K>, { family, maxIterations, tolerance }: ReturnType<typeof glmSettings<F>>,
) {
  const { beta, covariance, ...metrics } = yield* irls(design, family, maxIterations, tolerance)
  return yield* calculation(() => glmReport(design, family, beta, covariance, metrics))
})

export function glmReport<K extends string, F extends GlmFamily>(
  design: Summary<K>, family: F, beta: readonly number[], covariance: Columns,
  metrics: Pick<GlmFit<object, K, F>, "logLikelihood" | "iterations" | "deviance" | "nullDeviance" | "pearsonChiSquare">,
) {
  const { logLikelihood, iterations, deviance, nullDeviance, pearsonChiSquare } = metrics
  return Object.freeze({
    ...report(design, beta, covariance, 1, null), logLikelihood, ...criteria(design.n, beta.length, logLikelihood),
    family, hasExposure: !!design.exposureExpression, iterations, deviance, nullDeviance, pearsonChiSquare,
  })
}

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
