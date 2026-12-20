import { Equal, Hash } from "effect"
import { DataViolation } from "../errors.ts"
import { floatUnits, fromUnits } from "./numeric.ts"

export type Exact = number | Rational

type Fraction = Readonly<{ n: bigint; d: bigint }>
const fromReduced = Symbol()
const rationalHash = Hash.string("Rational")
const maxSignificand = (1n << 53n) - 1n
const unitShift = 1074n
const unitScale = 1n << unitShift

export class Rational implements Equal.Equal {
  readonly #numerator: bigint
  readonly d: bigint

  private constructor(n: bigint, d: bigint) {
    this.d = d
    this.#numerator = n
    Object.freeze(this)
  }

  get n(): bigint { return this.#numerator }

  static is(value: unknown): value is Rational {
    return value !== null && typeof value === "object" && #numerator in value
  }

  static [fromReduced](n: bigint, d: bigint): Exact {
    if (d < 0n) {
      n = -n
      d = -d
    }
    if (d === 1n) {
      const value = Number(n)
      if (Number.isSafeInteger(value) || (Number.isFinite(value) && BigInt(value) === n)) return value
    } else if (n >= -maxSignificand && n <= maxSignificand && d <= unitScale && (d & (d - 1n)) === 0n) {
      // A reduced binary fraction has an odd numerator. All of its bits must fit in the significand.
      const denominator = Number(d)
      return denominator === Infinity ? Number(n) * 2 ** -52 / Number(d >> 52n) : Number(n) / denominator
    }
    return new Rational(n, d)
  }

  [Equal.symbol](that: unknown): boolean {
    return isRational(that) && this.n === that.n && this.d === that.d
  }

  [Hash.symbol](): number {
    return Hash.combine(rationalHash, Hash.combine(Hash.hash(this.n), Hash.hash(this.d)))
  }
}

export const isRational = Rational.is

function finite(value: number): number {
  if (!Number.isFinite(value)) {
    throw new DataViolation({ rule: "non-finite-arithmetic-input", message: "Exact arithmetic requires finite numbers" })
  }
  return value
}

function fraction(value: Exact): Fraction {
  if (typeof value !== "number") return value
  if (Number.isInteger(value)) return { n: BigInt(value), d: 1n }
  const units = floatUnits(finite(value))
  const divisor = units & -units
  return { n: units / divisor, d: unitScale / divisor }
}

function gcd(a: bigint, b: bigint): bigint {
  if (a < 0n) a = -a
  if (b < 0n) b = -b
  while (b > 1n) {
    const remainder = a % b
    a = b
    b = remainder
  }
  return b || a
}

function sum(a: Exact, b: Exact, subtract: boolean): Exact {
  const x = fraction(a)
  const y = fraction(b)
  // Use the LCM of the denominators. Only factors in their GCD can cancel after addition.
  const shared = gcd(x.d, y.d)
  const left = x.n * (y.d / shared)
  const scale = x.d / shared
  const right = y.n * scale
  const n = subtract ? left - right : left + right
  const divisor = gcd(n, shared)
  return Rational[fromReduced](n / divisor, scale * (y.d / divisor))
}

export function addExact(a: Exact, b: Exact): Exact { return sum(a, b, false) }
export function subExact(a: Exact, b: Exact): Exact { return sum(a, b, true) }

export function absExact(value: Exact): Exact {
  if (typeof value === "number") return Math.abs(finite(value))
  return value.n < 0n ? Rational[fromReduced](-value.n, value.d) : value
}

function product(a: Fraction, n: bigint, d: bigint): Exact {
  if (a.n === 0n || n === 0n) return 0
  const left = gcd(a.n, d)
  const right = gcd(n, a.d)
  return Rational[fromReduced]((a.n / left) * (n / right), (a.d / right) * (d / left))
}

export function mulExact(a: Exact, b: Exact): Exact {
  const y = fraction(b)
  return product(fraction(a), y.n, y.d)
}

export function divExact(a: Exact, b: Exact): Exact {
  if (b === 0) throw new DataViolation({ rule: "division-by-zero", message: "Cannot divide by zero" })
  const y = fraction(b)
  return product(fraction(a), y.d, y.n)
}

function order(a: number | bigint, b: number | bigint): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function compareExact(a: Exact, b: Exact): number {
  if (Number.isNaN(a) || Number.isNaN(b)) {
    throw new DataViolation({ rule: "unordered-arithmetic-input", message: "NaN cannot be compared in exact arithmetic" })
  }
  if (typeof a === "number" && typeof b === "number") return order(a, b)
  if (a === -Infinity || b === Infinity) return -1
  if (a === Infinity || b === -Infinity) return 1
  const x = fraction(a)
  const y = fraction(b)
  return x.d === y.d ? order(x.n, y.n) : order(x.n * y.d, y.n * x.d)
}

export function toFloat64(value: Exact): number {
  if (typeof value === "number") return value
  return value.d === 1n ? Number(value.n) : fromUnits(value.n << unitShift, value.d)
}

/** Convert a non-negative ratio to binary64 after taking its square root. */
export function sqrtRatio(n: bigint, d: bigint): number {
  if (n === 0n) return 0
  // Keep the radicand near 1. Squaring a perfectly representable deviation
  // can overflow or underflow a double before the root is taken.
  const exponent = Math.floor((n.toString(2).length - d.toString(2).length) / 2)
  const shift = unitShift - 2n * BigInt(exponent)
  const normalized = shift >= 0n ? fromUnits(n << shift, d) : fromUnits(n, d << -shift)
  if (exponent < -1075) return 0
  if (exponent === -1075) return Math.sqrt(normalized) > 1 ? Number.MIN_VALUE : 0
  if (exponent === 1024) return (Math.sqrt(normalized) * 2) * 2 ** 1023
  return Math.sqrt(normalized) * 2 ** exponent
}

export function sqrtExact(value: Exact): number {
  return typeof value === "number" ? Math.sqrt(value) : sqrtRatio(value.n, value.d)
}

export function floorExact(value: Exact): bigint {
  if (typeof value === "number") return BigInt(Math.floor(finite(value)))
  const whole = value.n / value.d
  return value.n < 0n && value.d !== 1n ? whole - 1n : whole
}
