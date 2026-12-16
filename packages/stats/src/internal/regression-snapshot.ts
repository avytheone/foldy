import { Schema } from "effect"
import { fail } from "../error.ts"
import { type GlmFamily, type GlmFit, glmReport, model, type OlsFit, olsReport, type RegressionFit } from "../regression.ts"
import { codec, type Identity } from "./declaration.ts"
import type { PreparedDesign } from "./design.ts"
import type { Columns } from "./qr.ts"

const positive = Schema.Finite.check(Schema.isGreaterThan(0))
const nonnegative = Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0))
const count = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))
const sample = { n: count, dropped: count }
const parameters = {
  features: Schema.Array(Schema.Struct({
    name: Schema.NonEmptyString, unit: positive, origin: Schema.Finite, offset: Schema.Finite, scale: positive,
  })),
  beta: Schema.Array(Schema.Finite),
  covariance: Schema.Array(Schema.Array(Schema.Finite)),
}

function header<I extends string, V extends number>(
  [id, version]: Identity<I, V>, bindings: string, { intercept, confidence }: PreparedDesign<string>,
) {
  return {
    id: Schema.Literal(id), version: Schema.Literal(version), bindings: Schema.Literal(bindings),
    intercept: Schema.Literal(intercept), confidence: Schema.Literal(confidence),
  }
}

function olsWire<I extends string, V extends number>(
  identity: Identity<I, V>, bindings: string, plan: PreparedDesign<string>, covariance: OlsFit<object, string>["covariance"],
) {
  return Schema.Struct({
    format: Schema.Literal("foldy/ols/1"), ...header(identity, bindings, plan), covariance: Schema.Literal(covariance),
    report: Schema.Struct(sample),
    parameters: Schema.Struct({ ...parameters, unit: positive, residual: nonnegative, total: nonnegative }),
  })
}

function glmWire<I extends string, V extends number, F extends GlmFamily>(
  identity: Identity<I, V>, bindings: string, plan: PreparedDesign<string>, family: F,
) {
  return Schema.Struct({
    format: Schema.Literal("foldy/glm/1"), ...header(identity, bindings, plan), family: Schema.Literal(family),
    report: Schema.Struct({
      ...sample, iterations: Schema.Int.check(Schema.isGreaterThan(0)), logLikelihood: Schema.Finite,
      deviance: nonnegative, nullDeviance: nonnegative, pearsonChiSquare: nonnegative,
    }),
    parameters: Schema.Struct(parameters),
  })
}

export type OlsSnapshot<I extends string, V extends number> = ReturnType<typeof olsWire<I, V>>["Type"]
export type GlmSnapshot<I extends string, V extends number, F extends GlmFamily> = ReturnType<typeof glmWire<I, V, F>>["Type"]

// A covariance can be singular (e.g. an exact fit). Allow roundoff at
// zero pivots while rejecting negative variances and indefinite matrices.
function checkCovariance(matrix: Columns, size: number) {
  if (matrix.length !== size || matrix.some((row, i) =>
    row.length !== size || row[i]! < 0 || row.some((value, j) => value !== matrix[j]?.[i]))) {
    fail("InvalidArgument", "Invalid covariance dimensions or symmetry")
  }
  const work = matrix.map(row => [...row])
  const tolerance = 64 * Number.EPSILON * size * matrix.reduce((max, row, i) => Math.max(max, row[i]!), 0)
  for (let k = 0; k < size; k++) {
    // Pivot to avoid dividing by a near-zero diagonal in a rank-deficient fit.
    let p = k
    for (let i = k + 1; i < size; i++) if (work[i]![i]! > work[p]![p]!) p = i
    if (p !== k) {
      const row = work[k]!
      work[k] = work[p]!
      work[p] = row
      for (const r of work) {
        const cell = r[k]!
        r[k] = r[p]!
        r[p] = cell
      }
    }
    const pivot = work[k]![k]!
    for (let i = k; i < size; i++) {
      if (work[i]![i]! < -tolerance || (pivot <= tolerance && work[i]!.some((x, j) => j >= k && Math.abs(x) > tolerance))) {
        fail("InvalidArgument", "Covariance must be positive semidefinite")
      }
    }
    if (pivot <= tolerance) return
    for (let i = k + 1; i < size; i++) {
      const ratio = work[i]![k]! / pivot
      for (let j = k + 1; j < size; j++) work[i]![j]! -= ratio * work[k]![j]!
    }
  }
}

function restore<K extends string>(
  plan: PreparedDesign<K>, { report, parameters }: OlsSnapshot<string, number> | GlmSnapshot<string, number, GlmFamily>,
) {
  const { expressions, exposureExpression, confidence, intercept } = plan
  const { n, dropped } = report
  const { features, beta, covariance } = parameters
  const p = expressions.entries.length + Number(intercept)
  if (features.length !== expressions.entries.length || beta.length !== p || n <= p || !Number.isSafeInteger(n + dropped)) {
    fail("InvalidArgument", "Invalid regression dimensions or sample size")
  }
  checkCovariance(covariance, p)
  return {
    n, dropped, expressions, exposureExpression, confidence, intercept,
    features: Object.freeze(features.map((feature, i) => {
      const [name] = expressions.entries[i]!
      if (feature.name !== name || (!intercept && (feature.origin !== 0 || feature.offset !== 0))) {
        fail("InvalidArgument", "Invalid predictor name, order or centering")
      }
      return Object.freeze({ ...feature, name })
    })),
  }
}

function common<I extends string, V extends number, X extends object, K extends string>(
  [id, version]: Identity<I, V>, bindings: string, fit: RegressionFit<X, K>,
) {
  const { confidence, intercept, beta, covariance, features } = fit[model]
  return {
    id, version, bindings, confidence, intercept, report: { n: fit.n, dropped: fit.dropped },
    parameters: { features, beta, covariance },
  }
}

export function olsCodec<I extends string, V extends number, X extends object, K extends string, M extends OlsFit<X, K>>(
  identity: Identity<I, V>, bindings: string, plan: PreparedDesign<K>, covariance: M["covariance"], wrap: (fit: OlsFit<X, K>) => M,
) {
  return codec<I, V, M, OlsSnapshot<I, V>>(identity, olsWire(identity, bindings, plan, covariance), fit => {
    const data = common(identity, bindings, fit)
    return {
      ...data, format: "foldy/ols/1", covariance,
      parameters: { ...data.parameters, unit: fit[model].unit, ...fit[model].squares! },
    }
  }, data => {
    const design = restore(plan, data)
    const { beta, covariance: matrix, unit, residual, total } = data.parameters
    if (residual > total * (1 + 1e-10)) fail("InvalidArgument", "Residual sum of squares exceeds total")
    return wrap(olsReport(design, covariance, beta, matrix, unit, residual, total))
  })
}

export function glmCodec<I extends string, V extends number, X extends object, K extends string, F extends GlmFamily, M extends GlmFit<X, K, F>>(
  identity: Identity<I, V>, bindings: string, plan: PreparedDesign<K>, family: F, wrap: (fit: GlmFit<X, K, F>) => M,
) {
  return codec<I, V, M, GlmSnapshot<I, V, F>>(identity, glmWire(identity, bindings, plan, family), fit => {
    const data = common(identity, bindings, fit)
    const { iterations, deviance, nullDeviance, pearsonChiSquare, logLikelihood } = fit
    return {
      ...data, format: "foldy/glm/1", family,
      report: { ...data.report, iterations, deviance, nullDeviance, pearsonChiSquare, logLikelihood },
    }
  }, data => {
    const design = restore(plan, data)
    const { beta, covariance } = data.parameters
    return wrap(glmReport(design, family, beta, covariance, data.report))
  })
}
