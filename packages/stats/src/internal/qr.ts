import { fail, result } from "../error.ts"
import { dot, sum } from "./numbers.ts"

export type Columns = readonly (readonly number[])[]
export interface LeastSquares {
  readonly beta: number[]
  /** Inverse information matrix in the original column order. */
  readonly bread: number[][]
}

/** Pivoted Householder QR. Both operands are already weighted if needed.
 * Columns, response and row labels belong to the caller. Never mutate them.
 */
export function leastSquares(design: Columns, response: readonly number[]): LeastSquares {
  const n = response.length, p = design.length
  const x = design.map(column => Float64Array.from(column))
  const y = Float64Array.from(response)
  const permutation = Array.from({ length: p }, (_, j) => j)
  const norm = (v: Float64Array, start: number) => Math.sqrt(sum(n - start, i => v[start + i]! ** 2))
  let threshold = 0

  for (let k = 0; k < p; k++) {
    let pivot = k, largest = norm(x[k]!, k)
    for (let j = k + 1; j < p; j++) {
      const size = norm(x[j]!, k)
      if (size > largest) { largest = size; pivot = j }
    }
    if (k === 0) threshold = largest * Number.EPSILON * Math.max(n, p)
    if (!(largest > threshold)) {
      fail("SingularDesign", `The design matrix has rank ${k} of ${p}. Remove constant or linearly dependent predictors.`)
    }
    if (pivot !== k) {
      const tmp = x[k]!, index = permutation[k]!
      x[k] = x[pivot]!
      x[pivot] = tmp
      permutation[k] = permutation[pivot]!
      permutation[pivot] = index
    }

    const v = x[k]!
    const diagonal = v[k]! >= 0 ? -largest : largest
    v[k]! -= diagonal
    const scale = 2 / sum(n - k, i => v[k + i]! ** 2)
    const reflect = (column: Float64Array) => {
      const factor = scale * sum(n - k, i => v[k + i]! * column[k + i]!)
      for (let i = k; i < n; i++) column[i]! -= factor * v[i]!
    }
    for (let j = k + 1; j < p; j++) reflect(x[j]!)
    reflect(y)
    v[k] = diagonal
  }

  // Solve R b = Qᵀ y, then R B = I. Unpivot rows before forming B Bᵀ.
  function solve(rhs: (j: number) => number) {
    const out = Array<number>(p)
    for (let j = p - 1; j >= 0; j--) {
      const rest = sum(p - j - 1, i => x[j + i + 1]![j]! * out[permutation[j + i + 1]!]!)
      out[permutation[j]!] = result((rhs(j) - rest) / x[j]![j]!, "QR solution")
    }
    return out
  }
  const beta = solve(i => y[i]!)
  const inverse = permutation.map((_, j) => solve(i => i === j ? 1 : 0))
  const rows = permutation.map((_, j) => inverse.map(col => col[j]!))
  return { beta, bread: rows.map(a => rows.map(b => dot(a, b))) }
}

export function multiply(matrix: Columns, vector: readonly number[]) {
  return matrix.map(row => dot(row, vector))
}

export const quadratic = (matrix: Columns, vector: readonly number[]) => dot(vector, multiply(matrix, vector))
export const fitted = (design: Columns, beta: readonly number[]) =>
  design[0]!.map((_, i) => sum(beta.length, j => beta[j]! * design[j]![i]!))

/** Leverage-adjusted sandwich covariance, without constructing the n × n hat matrix. */
export function hc3(design: Columns, bread: Columns, residuals: readonly number[]) {
  const covariance = bread.map(row => row.map(() => 0))
  const p = bread.length
  for (let i = 0; i < residuals.length; i++) {
    const row = design.map(column => column[i]!)
    const u = multiply(bread, row)
    const gap = 1 - dot(row, u)
    if (gap <= Number.EPSILON * 32 * p) fail("SingularDesign", "HC3 is undefined at leverage one")
    const weight = (residuals[i]! / gap) ** 2
    for (let j = 0; j < p; j++) {
      for (let k = 0; k <= j; k++) covariance[j]![k]! += weight * u[j]! * u[k]!
    }
  }
  for (let j = 0; j < p; j++) for (let k = 0; k < j; k++) covariance[k]![j] = covariance[j]![k]!
  return covariance
}
