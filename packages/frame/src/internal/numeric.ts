// Every finite Float64 is a multiple of Number.MIN_VALUE (2 ** -1074).
// These units keep large products and tiny terms intact until rounding.
const fractionBits = 52n
const implicitBit = 1n << fractionBits
const fractionMask = implicitBit - 1n
const floatBits = new DataView(new ArrayBuffer(8))

export function floatUnits(value: number): bigint {
  if (value === 0) return 0n
  floatBits.setFloat64(0, value)
  const bits = floatBits.getBigUint64(0)
  const exponent = (bits >> fractionBits) & 0x7ffn
  const fraction = bits & fractionMask
  const units = exponent === 0n ? fraction : (fraction | implicitBit) << (exponent - 1n)
  return bits >> 63n ? -units : units
}

// Divide by a positive denominator and round to the nearest Float64, breaking ties to even.
export function fromUnits(numerator: bigint, denominator: bigint): number {
  if (numerator === 0n) return 0
  const negative = numerator < 0n
  const magnitude = negative ? -numerator : numerator
  const whole = denominator === 1n ? magnitude : magnitude / denominator
  // A significand holds at most 53 bits. Round subnormal numbers to integral units.
  const shift = Math.max(0, whole.toString(2).length - 53)
  const bitsToDrop = BigInt(shift)
  const divisor = denominator << bitsToDrop
  const significand = whole >> bitsToDrop
  const twiceRemainder = 2n * (magnitude - significand * divisor)
  const roundUp = twiceRemainder > divisor || (twiceRemainder === divisor && (significand & 1n) !== 0n)
  const value = Number(roundUp ? significand + 1n : significand) * 2 ** (shift - 1074)
  return negative ? -value : value
}

const oneInUnits = 1n << 1074n

export function interpolateFinite(lower: number, upper: number, fraction: number): number {
  const above = floatUnits(fraction)
  return fromUnits(floatUnits(lower) * (oneInUnits - above) + floatUnits(upper) * above, oneInUnits)
}
