import { type Executor, Frame, type FrameError } from "@foldy/frame"
import { Effect } from "effect"
import { dual } from "effect/Function"
import { calculation, fail, result, type StatsError } from "./error.ts"
import { training } from "./internal/design.ts"
import { quadratic } from "./internal/qr.ts"
import type { Analysis, Category, Selector } from "./internal/sample.ts"
import { covarianceOf, linear, type OlsFit, type OlsOptions } from "./regression.ts"

export interface InfluenceOptions<A extends object, K extends string, Id extends Category> extends OlsOptions<A, K> {
  /** Stable row identity. Keys must be unique among complete cases. */
  readonly key: Selector<A, Id>
}

export interface Influence<Id extends Category> {
  readonly key: Id
  readonly fitted: number
  readonly residual: number
  readonly leverage: number
  /** Internally studentized residual, using the full model's residual scale. */
  readonly studentized: number | null
  /** Leave-one-out residual. Null at leverage one. */
  readonly pressResidual: number | null
  readonly cooksDistance: number | null
}

export interface OlsInfluence<A extends object, K extends string, Id extends Category> {
  readonly fit: OlsFit<A, K>
  /** A local frame containing exactly the training cases, in input order. */
  readonly diagnostics: Frame<Influence<Id>>
}

/** Compute diagnostics while the original design is still available. A new
 * batch of rows must never be treated as observations of the fitted sample. */
export const olsInfluence: {
  <A extends object, const K extends string, Id extends Category>(options: InfluenceOptions<A, K, Id>):
    <E, R>(input: Frame<A, E, R>) => Analysis<OlsInfluence<A, K, Id>, E, R>
  <A extends object, E, R, const K extends string, Id extends Category>(input: Frame<A, E, R>, options: InfluenceOptions<NoInfer<A>, K, Id>):
    Analysis<OlsInfluence<A, K, Id>, E, R>
} = dual(2, Effect.fn("Stats.olsInfluence")(function*<A extends object, E, R, K extends string, Id extends Category>(
  input: Frame<A, E, R>, options: InfluenceOptions<A, K, Id>,
): Effect.fn.Return<OlsInfluence<A, K, Id>, E | FrameError | StatsError, R | Executor> {
  const covariance = yield* calculation(() => {
    if (typeof options?.key !== "function") fail("InvalidArgument", "olsInfluence requires a key selector")
    return covarianceOf(options.covariance)
  })
  const design = yield* training(input, "gaussian", options, options.key)
  const { fit, bread, residuals, residualVariance, unit } = yield* calculation(() => linear(design, covariance))
  const { x, y, keys } = design
  const p = x.length, sd = Math.sqrt(residualVariance)
  const tolerance = 32 * Number.EPSILON * p
  const rows: Influence<Id>[] = []
  for (let start = 0; start < y.length; start += 1024) {
    if (start > 0) yield* Effect.yieldNow
    yield* calculation(() => {
      for (let i = start; i < Math.min(y.length, start + 1024); i++) {
        const h = result(quadratic(bread, x.map(column => column[i]!)), "Leverage")
        if (h < -tolerance || h > 1 + tolerance) fail("NumericRange", "Leverage outside [0, 1] in an ill-conditioned design")
        const leverage = Math.min(1, Math.max(0, h)), gap = 1 - leverage
        const residual = result(residuals[i]! * unit, "Residual")
        const t = gap <= tolerance || sd === 0 ? null : result(residuals[i]! / (sd * Math.sqrt(gap)), "Studentized residual")
        rows.push({
          key: keys![i] as Id, fitted: result(y[i]! - residual, "Fitted response"), residual, leverage, studentized: t,
          pressResidual: gap <= tolerance ? null : result(residual / gap, "Leave-one-out residual"),
          cooksDistance: t === null ? null : result(t ** 2 * leverage / (p * gap), "Cook's distance"),
        })
      }
    })
  }
  return { fit, diagnostics: Frame.fromRows(rows) }
}))
