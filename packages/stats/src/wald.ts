import { calculation, fail, result } from "./error.ts"
import { dot, sum } from "./internal/numbers.ts"
import { multiply } from "./internal/qr.ts"
import { fRatio, gammaRatio } from "./internal/special.ts"
import { type Constraint, constraint, model, type RegressionFit } from "./regression.ts"

export interface WaldResult {
  readonly reference: "F" | "chi-square"
  readonly statistic: number
  readonly df: number
  /** Denominator degrees of freedom of the F reference, null for chi-square. */
  readonly dfResidual: number | null
  readonly pValue: number
}

/** Jointly test independent linear restrictions. Scale each equation by its
 * own standard error before factoring the correlation matrix of the contrasts. */
export function wald<A extends object, K extends string>(
  fit: RegressionFit<A, K>, constraints: readonly Constraint<NoInfer<K>>[],
) {
  return calculation((): WaldResult => {
    const { beta, covariance, unit } = fit[model]
    if (!Array.isArray(constraints) || constraints.length < 1) fail("InvalidArgument", "Supply at least one restriction")
    const df = constraints.length
    if (df > beta.length) fail("SingularDesign", "More restrictions than fitted parameters")
    const equations = Array.from(constraints, item => {
      const { vector, nullValue } = constraint(fit, item)
      const product = multiply(covariance, vector)
      const scale = Math.sqrt(dot(vector, product))
      if (!(scale > 0)) fail("SingularDesign", "A restriction has no positive variance")
      const z = (dot(vector, beta) - nullValue / unit) / scale
      return { vector, product, scale, z }
    })
    // Solve L u = z. The quadratic form equals uᵀu, no explicit inverse.
    const factor: number[][] = [], u: number[] = []
    for (const eq of equations) {
      const row: number[] = []
      for (let j = 0; j < factor.length; j++) {
        const other = equations[j]!
        const r = dot(eq.vector, other.product) / eq.scale / other.scale
        const lower = factor[j]!
        row.push((r - sum(j, k => row[k]! * lower[k]!)) / lower[j]!)
      }
      const diagonal = 1 - dot(row, row)
      if (!(diagonal > 32 * Number.EPSILON * df)) fail("SingularDesign", "Restrictions have singular covariance")
      const root = Math.sqrt(diagonal)
      u.push((eq.z - dot(row, u)) / root)
      row.push(root)
      factor.push(row)
    }
    const value = result(dot(u, u), "Wald statistic")
    if (fit.family !== "gaussian") return {
      reference: "chi-square", statistic: value, df, dfResidual: null, pValue: gammaRatio(df / 2, value / 2, true),
    }
    const dfResidual = fit.dfResidual, statistic = value / df
    return { reference: "F", statistic, df, dfResidual, pValue: fRatio(df, dfResidual, statistic, true) }
  })
}
