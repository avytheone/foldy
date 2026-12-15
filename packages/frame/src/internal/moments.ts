import { InvalidPlan } from "../errors.ts"
import type { MomentSpec } from "./expression.ts"
import { floatUnits, fromUnits, unitShift } from "./numeric.ts"
import { addExact, compareExact, divExact, type Exact, mulExact, sqrtExact, sqrtRatio, subExact } from "./rational.ts"

const scale = 1n << 1074n

export function validateMoment(spec: MomentSpec): void {
  if (spec.operator !== "correlation" && (!Number.isSafeInteger(spec.ddof) || spec.ddof < 0)) {
    throw new InvalidPlan({ message: `${spec.operator} ddof must be a non-negative safe integer` })
  }
}

/** Streaming first and second moments of finite binary64 observations.
 * Supply y for every observation of a paired sample. The caller handles nulls.
 */
export class Float64Moments {
  #n = 0n
  #x = 0n
  #y = 0n
  #xx = 0n
  #yy = 0n
  #xy = 0n

  /** Shared exact sums and triangular cross-products for columns with a
   * common set of complete rows. Batches can use different binary units. */
  static pairwise(width: number) {
    let n = 0n
    const sums = Array<bigint>(width).fill(0n)
    const products = sums.map((_, i) => Array<bigint>(i + 1).fill(0n))
    return {
      addBatch(columns: readonly (readonly number[])[], start: number, end: number) {
        // Strip shared trailing zeros before multiplying. Dividing by a
        // power of two is exact. Very wide ranges use the bit-level path.
        const shifts = columns.map(values => {
          let min = Infinity
          for (let i = start; i < end; i++) {
            const x = Math.abs(values[i]!)
            if (x > 0 && x < min) min = x
          }
          return min === Infinity ? 0 : unitShift(min)
        })
        const compact = columns.map((values, j) => {
          const shift = shifts[j]!, unit = 2 ** (shift - 1074)
          const valuesInUnits = Array<bigint>(end - start)
          let sum = 0n
          for (let i = start; i < end; i++) {
            const x = values[i]!, scaled = x / unit
            const integer = Number.isFinite(scaled) ? BigInt(scaled) : floatUnits(x) >> BigInt(shift)
            valuesInUnits[i - start] = integer
            sum += integer
          }
          sums[j]! += sum << BigInt(shift)
          return valuesInUnits
        })
        for (let j = 0; j < width; j++) {
          for (let k = 0; k <= j; k++) {
            const a = compact[j]!, b = compact[k]!
            let product = 0n
            for (let i = 0; i < a.length; i++) product += a[i]! * b[i]!
            products[j]![k]! += product << BigInt(shifts[j]! + shifts[k]!)
          }
        }
        n += BigInt(end - start)
      },
      pair(i: number, j: number) {
        const totals = new Float64Moments()
        totals.#n = n
        totals.#x = sums[i]!
        totals.#y = sums[j]!
        totals.#xx = products[i]![i]!
        totals.#yy = products[j]![j]!
        totals.#xy = products[Math.max(i, j)]![Math.min(i, j)]!
        return totals
      },
    }
  }

  #addUnits(a: bigint): void {
    this.#n++
    this.#x += a
    this.#xx += a * a
  }

  /** One observation of x − y, without rounding away variation between pairs. */
  addDifference(x: number, y: number): void {
    this.#addUnits(floatUnits(x) - floatUnits(y))
  }

  add(x: number, y?: number): void {
    const a = floatUnits(x)
    this.#addUnits(a)
    if (y === undefined) return
    const b = floatUnits(y)
    this.#y += b
    this.#yy += b * b
    this.#xy += a * b
  }

  get count() { return Number(this.#n) }

  mean(): number | null {
    return this.#n === 0n ? null : fromUnits(this.#x, this.#n)
  }

  /** Subtract the comparison mean and optional null offset before rounding. */
  difference(other: Float64Moments | number, offset = 0): number | null {
    if (this.#n === 0n) return null
    const adjusted = this.#x - this.#n * floatUnits(offset)
    if (typeof other === "number") return fromUnits(adjusted - this.#n * floatUnits(other), this.#n)
    if (other.#n === 0n) return null
    return fromUnits(adjusted * other.#n - other.#x * this.#n, this.#n * other.#n)
  }

  variance(ddof = 1): number | null {
    if (this.#n <= ddof) return null
    return fromUnits(this.#n * this.#xx - this.#x ** 2n, this.#n * (this.#n - BigInt(ddof)) * scale)
  }

  stdDev(ddof = 1): number | null {
    if (this.#n <= ddof) return null
    return sqrtRatio(this.#n * this.#xx - this.#x ** 2n, this.#n * (this.#n - BigInt(ddof)) * scale ** 2n)
  }

  covariance(ddof = 1): number | null {
    if (this.#n <= ddof) return null
    return fromUnits(this.#n * this.#xy - this.#x * this.#y, this.#n * (this.#n - BigInt(ddof)) * scale)
  }

  correlation(): number | null {
    const xx = this.#n * this.#xx - this.#x ** 2n
    const yy = this.#n * this.#yy - this.#y ** 2n
    if (xx === 0n || yy === 0n) return null
    const xy = this.#n * this.#xy - this.#x * this.#y
    return (xy < 0n ? -1 : 1) * sqrtRatio(xy * xy, xx * yy)
  }

  finish(spec: MomentSpec) {
    return spec.operator === "correlation" ? this.correlation() : this[spec.operator](spec.ddof)
  }
}

// Exact plans may contain rationals with non-binary denominators. Only the
// square roots in stdDev and correlation cross the binary64 boundary.
export class ExactMoments {
  #n = 0
  #x: Exact = 0
  #y: Exact = 0
  #xx: Exact = 0
  #yy: Exact = 0
  #xy: Exact = 0

  add(x: Exact, y?: Exact): void {
    this.#n++
    this.#x = addExact(this.#x, x)
    this.#xx = addExact(this.#xx, mulExact(x, x))
    if (y === undefined) return
    this.#y = addExact(this.#y, y)
    this.#yy = addExact(this.#yy, mulExact(y, y))
    this.#xy = addExact(this.#xy, mulExact(x, y))
  }

  finish(spec: MomentSpec): Exact | null {
    const n = this.#n
    const ddof = spec.operator === "correlation" ? 1 : spec.ddof
    if (n <= ddof) return null
    const centered = (product: Exact, a: Exact, b: Exact) => subExact(product, divExact(mulExact(a, b), n))
    const xx = centered(this.#xx, this.#x, this.#x)
    if (spec.operator === "variance") return divExact(xx, n - ddof)
    if (spec.operator === "stdDev") return sqrtExact(divExact(xx, n - ddof))
    const xy = centered(this.#xy, this.#x, this.#y)
    if (spec.operator === "covariance") return divExact(xy, n - ddof)
    const yy = centered(this.#yy, this.#y, this.#y)
    if (xx === 0 || yy === 0) return null
    return compareExact(xy, 0) * sqrtExact(divExact(mulExact(xy, xy), mulExact(xx, yy)))
  }
}
