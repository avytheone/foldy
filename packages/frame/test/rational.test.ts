import { expect, test } from "@effect/vitest"
import { Equal, HashMap, Option } from "effect"
import { DataViolation } from "../src/errors.ts"
import { addExact, compareExact, divExact, floorExact, isRational, mulExact, subExact, toFloat64 } from "../src/internal/rational.ts"

test("reads numbers as binary fractions and converts representable results back to numbers", () => {
  expect(subExact(mulExact(0.1, 10), 1)).toBe(2 ** -54)
  expect(subExact(addExact(1, Number.MIN_VALUE), 1)).toBe(Number.MIN_VALUE)
  expect(divExact(2 ** -1022, 2 ** 52)).toBe(Number.MIN_VALUE)
  expect(addExact(Number.MAX_SAFE_INTEGER, 1)).toBe(2 ** 53)
  const successor = addExact(2 ** 53, 1)
  expect(isRational(successor)).toBe(true)
  expect(subExact(successor, 1)).toBe(2 ** 53)
  expect(divExact(mulExact(Number.MAX_VALUE, 2), 2)).toBe(Number.MAX_VALUE)
})

test("uses reduced fractions as keys and distinguishes plain objects of the same shape", () => {
  const a = divExact(-2, -6)
  const b = subExact(divExact(5, 6), 0.5)
  const plain = { n: 1n, d: 3n }
  expect(a).toMatchObject(plain)
  expect(Object.isFrozen(a)).toBe(true)
  expect(Equal.equals(a, b)).toBe(true)
  expect(Equal.equals(a, plain)).toBe(false)
  expect(Equal.equals(plain, a)).toBe(false)
  const index = HashMap.make<ReadonlyArray<readonly [ReadonlyArray<unknown>, string]>>([[a], "fraction"], [[plain], "object"])
  expect(Option.getOrUndefined(HashMap.get(index, [b]))).toBe("fraction")
  expect(Option.getOrUndefined(HashMap.get(index, [{ ...plain }]))).toBe("object")
  expect(addExact(divExact(1, 6), divExact(1, 15))).toMatchObject({ n: 7n, d: 30n })
  expect(mulExact(divExact(15, -7), divExact(7, 12))).toBe(-1.25)
  expect(divExact(divExact(5, 6), divExact(-10, 9))).toBe(-0.75)
})

test("rounds ties to even without losing a tiny remainder", () => {
  const halfUlp = 2 ** -53
  const lowerEven = addExact(1, halfUlp)
  const upperEven = addExact(1 + Number.EPSILON, halfUlp)
  expect(toFloat64(lowerEven)).toBe(1)
  expect(toFloat64(upperEven)).toBe(1 + 2 * Number.EPSILON)
  expect(toFloat64(addExact(lowerEven, Number.MIN_VALUE))).toBe(1 + Number.EPSILON)
  expect(toFloat64(subExact(0, upperEven))).toBe(-(1 + 2 * Number.EPSILON))
})

test("rounds near zero, normal values and infinity", () => {
  const min = Number.MIN_VALUE
  const halfMin = divExact(min, 2)
  expect(toFloat64(halfMin)).toBe(0)
  expect(toFloat64(subExact(0, halfMin))).toBe(-0)
  expect(toFloat64(divExact(min, 3))).toBe(0)
  expect(toFloat64(divExact(mulExact(min, 2), 3))).toBe(min)
  expect(toFloat64(mulExact(min, 1.5))).toBe(2 * min)
  const normal = 2 ** -1022
  const normalBoundary = subExact(normal, halfMin)
  expect(toFloat64(normalBoundary)).toBe(normal)
  expect(toFloat64(subExact(normalBoundary, divExact(min, 4)))).toBe(normal - min)
  const overflowBoundary = addExact(Number.MAX_VALUE, 2 ** 970)
  for (const sign of [1, -1]) {
    expect(toFloat64(mulExact(sign, overflowBoundary))).toBe(sign * Infinity)
    expect(toFloat64(mulExact(sign, subExact(overflowBoundary, min)))).toBe(sign * Number.MAX_VALUE)
  }
})

test("compares and floors fractions before rounding", () => {
  const third = divExact(1, 3)
  const before = subExact(1, Number.MIN_VALUE)
  expect(compareExact(third, 1 / 3)).toBe(1)
  expect(compareExact(1 / 3, third)).toBe(-1)
  expect(compareExact(third, divExact(2, 6))).toBe(0)
  expect(compareExact(third, divExact(2, 5))).toBe(-1)
  expect(compareExact(-Infinity, third)).toBe(-1)
  expect(compareExact(third, Infinity)).toBe(-1)
  expect(compareExact(Infinity, Infinity)).toBe(0)
  expect(compareExact(Infinity, -Infinity)).toBe(1)
  expect(floorExact(before)).toBe(0n)
  expect(floorExact(divExact(-5, 3))).toBe(-2n)
  expect(floorExact(-2.5)).toBe(-3n)
})

test("reports DataViolation for invalid ordering, nonfinite operands and division by zero", () => {
  for (const value of [NaN, Infinity, -Infinity]) {
    for (const operation of [addExact, subExact, mulExact, divExact]) {
      expect(() => operation(value, 1)).toThrow(DataViolation)
      expect(() => operation(1, value)).toThrow(DataViolation)
    }
    expect(() => floorExact(value)).toThrow(DataViolation)
  }
  expect(() => compareExact(NaN, Infinity)).toThrow(DataViolation)
  expect(() => compareExact(1, NaN)).toThrow(DataViolation)
  expect(() => divExact(1, -0)).toThrow(expect.objectContaining({ _tag: "DataViolation", rule: "division-by-zero" }))
})
