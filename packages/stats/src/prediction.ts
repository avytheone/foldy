import { Expr, type Frame } from "@foldy/frame"
import { extendFloat64, rowExpressionScope, type ScopedColumns } from "@foldy/frame/adapter"
import { calculation, fail, finite, positive, probability, result } from "./error.ts"
import { type Family, linkInverse } from "./internal/design.ts"
import type { ConfidenceInterval } from "./internal/inference.ts"
import { dot } from "./internal/numbers.ts"
import { quadratic } from "./internal/qr.ts"
import { checkExpression, entries, type NumericColumns, type Selector } from "./internal/sample.ts"
import { criticalValue, model, type RegressionFit } from "./regression.ts"

export interface EstimateOptions<K extends string, F extends Family = Family> {
  /** Values of the named predictor expressions in their original units. */
  readonly predictors: Readonly<Record<K, number>>
  /** Exposure for this prediction. Poisson only. Defaults to one unit. */
  readonly exposure?: "poisson" extends F ? number : never
  readonly confidence?: number
  /** A future observation interval requires classical OLS. Default: the conditional mean. */
  readonly interval?: "mean" | "prediction"
}
export interface Estimate {
  readonly estimate: number
  readonly linearPredictor: number
  readonly linkStandardError: number
  readonly interval: "mean" | "prediction"
  readonly confidenceInterval: ConfidenceInterval
}

export function estimate<A extends object, K extends string, F extends Family>(
  fit: RegressionFit<A, K> & { readonly family: F }, options: EstimateOptions<NoInfer<K>, NoInfer<F>>,
) {
  return calculation((): Estimate => {
    const params = fit[model]
    const { predictors, exposure, confidence = params.confidence, interval = "mean" } = options ?? {}
    if (exposure !== undefined && fit.family !== "poisson") fail("InvalidArgument", "Only Poisson regression accepts exposure")
    const adjustment = exposure === undefined ? 0 : Math.log(positive(exposure, "exposure"))
    probability(confidence, "confidence", true)
    if (interval !== "mean" && interval !== "prediction") fail("InvalidArgument", "Unknown interval")
    if (interval === "prediction" && !(fit.family === "gaussian" && "covariance" in fit && fit.covariance === "classical")) {
      fail("InvalidArgument", "Prediction intervals require classical OLS")
    }
    if (!predictors || typeof predictors !== "object" || Array.isArray(predictors) || Object.keys(predictors).length !== params.features.length) {
      fail("InvalidArgument", "Supply exactly the fitted predictor names")
    }
    const row = params.intercept ? [1] : []
    for (const { name, unit, origin, offset, scale } of params.features) {
      if (!Object.hasOwn(predictors, name)) fail("InvalidArgument", `Missing predictor ${JSON.stringify(name)}`)
      row.push((finite(predictors[name], name) / unit - origin - offset) / scale)
    }
    const linearPredictor = result(dot(params.beta, row) * params.unit + adjustment, "Linear predictor")
    const variance = quadratic(params.covariance, row) + (interval === "prediction" ? params.residualVariance! : 0)
    const linkStandardError = result(Math.sqrt(variance) * params.unit, "Standard error")
    const width = criticalValue(fit.family === "gaussian" ? fit.dfResidual : null, (1 - confidence) / 2) * linkStandardError
    const response = (value: number) => result(linkInverse(fit.family, value), "Fitted response")
    return {
      estimate: response(linearPredictor), linearPredictor, linkStandardError, interval,
      confidenceInterval: { level: confidence, lower: response(linearPredictor - width), upper: response(linearPredictor + width) },
    }
  })
}

type RowKeys<A> = A extends unknown ? keyof A : never
type Fresh<A, N extends string> = Extract<N, RowKeys<A>> extends never ? unknown : never
type Scored<B, N extends string> = B & Readonly<Record<N, number>>
type Rebind<B extends object, K extends string, N extends string, F extends Family = Family> = {
  readonly as: N
  readonly predictors: NumericColumns<B, K>
  /** Rebinding starts with one unit of exposure. Supply the new duration to predict counts. */
  readonly exposure?: "poisson" extends F ? Selector<B, number> : never
}
type Reuse<N extends string> = { readonly as: N; readonly predictors?: never; readonly exposure?: never }

export function predict<A extends object, K extends string, B extends A, E, R, const N extends string>(
  fit: RegressionFit<A, K>, input: Frame<B, E, R>, options: Reuse<N> & Fresh<NoInfer<B>, N>,
): Frame<Scored<B, N>, E, R>
export function predict<A extends object, K extends string, B extends object, E, R, const N extends string, F extends Family>(
  fit: RegressionFit<A, K> & { readonly family: F }, input: Frame<B, E, R>,
  options: Rebind<NoInfer<B>, NoInfer<K>, N, NoInfer<F>> & Fresh<NoInfer<B>, N>,
): Frame<Scored<B, N>, E, R>
export function predict<A extends object, K extends string, const N extends string>(
  fit: RegressionFit<A, K>, options: Reuse<N>,
): <B extends A, E, R>(input: Frame<B, E, R> & Fresh<NoInfer<B>, N>) => Frame<Scored<B, N>, E, R>
export function predict<A extends object, K extends string, B extends object, const N extends string, F extends Family>(
  fit: RegressionFit<A, K> & { readonly family: F }, options: Rebind<B, NoInfer<K>, N, NoInfer<F>>,
): <E, R>(input: Frame<B, E, R> & Fresh<NoInfer<B>, N>) => Frame<Scored<B, N>, E, R>
export function predict<A extends object, K extends string, B extends object, E, R, const N extends string>(
  fit: RegressionFit<A, K>, inputOrOptions: Frame<B, E, R> | Reuse<N> | Rebind<B, K, N>,
  options?: Reuse<N> | Rebind<B, K, N>,
) {
  const { as, predictors, exposure } = options ?? (inputOrOptions as Reuse<N> | Rebind<B, K, N>) ?? {}
  const apply = (input: Frame<B, E, R>) => {
    const invalid = (message: string) => extendFloat64<B, E, R, N>(input, { _tag: "Invalid", message: `Stats.predict ${message}` })
    if (typeof as !== "string" || as.length === 0) return invalid("requires a nonempty output name")
    const params = fit[model]
    let bindings: ScopedColumns<number | null | undefined> = params.expressions
    let duration = params.exposureExpression
    if (exposure !== undefined && (!predictors || fit.family !== "poisson")) {
      return invalid("accepts a new exposure only when rebinding Poisson predictors")
    }
    if (predictors !== undefined) {
      const bound = rowExpressionScope<B>()
      try {
        bindings = { scope: bound.scope, entries: entries(predictors(bound.fields)) }
        for (const [name, expression] of bindings.entries) checkExpression(expression, name)
        duration = exposure === undefined ? undefined : exposure(bound.fields)
        if (exposure !== undefined) checkExpression(duration!, "exposure")
      } catch {
        return invalid("requires a valid predictors selector")
      }
      const names = new Set(bindings.entries.map(([name]) => name))
      if (names.size !== params.features.length || params.features.some(feature => !names.has(feature.name))) {
        return invalid("requires exactly the fitted predictor names")
      }
    }
    const { scope, fields } = rowExpressionScope<Readonly<Record<string, number>>>()
    const terms: Expr<number>[] = params.intercept ? [Expr.literal(params.beta[0]!)] : []
    for (const { name, unit, origin, offset, scale } of params.features) {
      terms.push(fields[name]!.div(unit).sub(origin).sub(offset).div(scale).mul(params.beta[terms.length]!))
    }
    // Balance the tree to avoid recursion depth proportional to the predictor count.
    for (let n = terms.length; n > 1;) {
      let next = 0
      for (let i = 0; i < n; i += 2) terms[next++] = i + 1 < n ? terms[i]!.add(terms[i + 1]!) : terms[i]!
      n = next
    }
    let eta = terms[0]!.mul(params.unit)
    if (duration !== undefined) {
      let name = "exposure"
      while (Object.hasOwn(fit.coefficients, name)) name = "_" + name
      bindings = { scope: bindings.scope, entries: [...bindings.entries, [name, duration]] }
      eta = eta.add(fields[name]!.log())
    }
    const response = fit.family === "gaussian" ? eta : fit.family === "poisson" ? eta.exp()
      : Expr.ifElse(eta.gte(0), Expr.literal(1).div(eta.mul(-1).exp().add(1)), eta.exp().div(eta.exp().add(1)))
    return extendFloat64(input, { _tag: "Extend", bindings, columns: { scope, entries: [[as, response]] } })
  }
  return options === undefined ? apply : apply(inputOrOptions as Frame<B, E, R>)
}
