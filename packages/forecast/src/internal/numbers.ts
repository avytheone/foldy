import { binaryUnit, result } from "@foldy/stats/adapter"

// Keep a sum of squares in units of its largest term. Neither large errors
// nor small differences should overflow or underflow on squaring.
export class Squares {
  private unit = 0
  private total = 0

  add(x: number) {
    const a = Math.abs(result(x, "Error"))
    if (a > this.unit) {
      this.total = this.total * (this.unit / a) ** 2 + 1
      this.unit = a
    } else if (a > 0) this.total += (a / this.unit) ** 2
  }

  root(divisor: number) {
    return result(this.unit * Math.sqrt(this.total / divisor), "Root mean square")
  }
}

/** Scale by an exact power of two before filtering, then shift near the first observation. */
export function normalize(values: readonly number[], center: boolean) {
  const unit = binaryUnit(values)
  const origin = center ? values[0]! / unit : 0
  return { unit, origin, y: values.map(x => x / unit - origin) }
}
