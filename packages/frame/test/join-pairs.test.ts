import { expect, test } from "@effect/vitest"
import { Effect, Stream } from "effect"
import { DataViolation, InvalidPlan } from "../src/errors.ts"
import { joinTables, validateJoin } from "../src/internal/join.ts"
import type { ColumnNames, JoinOptions } from "../src/internal/plan.ts"
import { toRowStream } from "../src/internal/row-data.ts"
import type { LocalTable } from "../src/internal/table.ts"

const options = { on: ["k"], how: "inner", cardinality: "many-to-many" } as const satisfies JoinOptions
const table = (rows: Iterable<object>, columns?: ColumnNames) => ({ rows, columns })
const output = (options: JoinOptions, left: LocalTable, right: LocalTable) =>
  toRowStream(Effect.runSync(joinTables(options, left, right)).rows)
const read = <E>(rows: Stream.Stream<object, E>) => Effect.runSync(Stream.runCollect(rows))
const join = (left: Iterable<object>, right: Iterable<object>, override: Partial<JoinOptions> = {}) =>
  output({ ...options, ...override }, table(left), table(right))

function once(rows: ReadonlyArray<object>): Iterable<object> {
  let started = false
  return {
    [Symbol.iterator]() {
      if (started) throw new Error("Input was read twice")
      started = true
      return rows[Symbol.iterator]()
    },
  }
}

test("rejects invalid keys, mode and cardinality during join validation", () => {
  for (const overrides of [
    { on: [] }, { on: [""] }, { on: ["k", "k"] }, { on: [1] },
    { on: "k" }, { how: "outer" }, { cardinality: "first" },
  ]) {
    expect(() => validateJoin({ ...options, ...overrides } as JoinOptions, undefined, undefined)).toThrow(InvalidPlan)
  }
  const left = new Set(["k", "trip"])
  const right = new Set(["k", "label"])
  expect(validateJoin(options, left, right)).toEqual(new Set(["k", "trip", "label"]))
  expect(validateJoin(options, left, undefined)).toBeUndefined()
  expect(() => validateJoin(options, undefined, new Set(["label"]))).toThrow(/right.*k/i)
  expect(() => validateJoin(options, new Set(["trip"]), undefined)).toThrow(/left.*k/i)
  expect(() => validateJoin(options, left, new Set(["k", "trip"]))).toThrow(/trip.*rename/i)
})

test("compares composite components individually without concatenation or coercion", () => {
  const left = [
    { k: "a|b", suffix: "c", trip: 1 }, { k: "a", suffix: "b|c", trip: 2 },
    { k: 1, suffix: "", trip: 3 }, { k: "1", suffix: "", trip: 4 }, { k: 1n, suffix: "", trip: 5 },
    { k: 9007199254740992n, suffix: "", trip: 6 }, { k: 9007199254740993n, suffix: "", trip: 7 },
    { k: { a: 1, b: 2 }, suffix: 0, trip: 8 },
  ]
  const right = [
    { k: "a", suffix: "b|c", label: "second" }, { k: "a|b", suffix: "c", label: "first" },
    { k: 1n, suffix: "", label: "bigint" }, { k: "1", suffix: "", label: "string" },
    { k: 1, suffix: "", label: "number" }, { k: 9007199254740993n, suffix: "", label: "next" },
    { k: 9007199254740992n, suffix: "", label: "previous" }, { k: { b: 2, a: 1 }, suffix: 0, label: "object" },
  ]
  const result = read(join(left, right, { on: ["k", "suffix"], cardinality: "one-to-one" }))
  expect(result).toEqual(left.map((row, i) => ({
    ...row, label: ["first", "second", "number", "string", "bigint", "previous", "next", "object"][i],
  })))
})

test("ignores missing components and inherited keys for matching and uniqueness", () => {
  const inherited = () => Object.assign(Object.create({ k: 1 }) as object, { suffix: 0 })
  const left = [
    { k: null, suffix: 0 }, { k: null, suffix: 0 }, { k: undefined, suffix: 0 },
    { k: 1, suffix: undefined }, { k: 1, suffix: undefined }, { k: 1 }, { k: 1 },
    inherited(), inherited(), { k: 1, suffix: 0 },
  ]
  const right = [
    { k: null, suffix: 0, label: "null" }, { k: null, suffix: 0, label: "null" },
    { k: undefined, suffix: 0, label: "undefined" }, { k: undefined, suffix: 0, label: "undefined" },
    { k: 1, label: "missing" }, { k: 1, label: "missing" },
    { k: 1, suffix: 0, label: "found" },
  ]
  const result = join(left, right, { on: ["k", "suffix"], how: "left", cardinality: "one-to-one" })
  expect(read(result)).toEqual(left.map((row, i) => ({ ...row, label: i === 9 ? "found" : null })))
})

test("keeps inferred key fields optional during execution", () => {
  const result = output({ ...options, how: "left" },
    table([{ trip: 1 }], new Set(["trip"])),
    table([{ k: 1, label: "known" }], new Set(["k", "label"])),
  )
  expect(read(result)).toEqual([{ trip: 1, label: null }])
})

test("copies and null-fills prototype-named own fields without mutating inputs", () => {
  const left = [{ k: 1, constructor: "trip" }, { k: 2, constructor: "orphan" }]
  const right = [{ k: 1, ["__proto__"]: { injected: true }, toString: "label" }]
  const result = read(join(left, right, { how: "left" }))
  expect(result).toEqual([
    { k: 1, constructor: "trip", ["__proto__"]: { injected: true }, toString: "label" },
    { k: 2, constructor: "orphan", ["__proto__"]: null, toString: null },
  ])
  for (const row of result) {
    expect(Object.getPrototypeOf(row)).toBe(Object.prototype)
    expect(Object.hasOwn(row, "__proto__")).toBe(true)
  }
  expect(left).toEqual([{ k: 1, constructor: "trip" }, { k: 2, constructor: "orphan" }])
  expect(right).toEqual([{ k: 1, ["__proto__"]: { injected: true }, toString: "label" }])
})

test("rejects name collisions in open inputs even across different join keys", () => {
  const left = [{ k: 1, ["__proto__"]: "left" }]
  const right = [{ k: 2, ["__proto__"]: "right" }]
  expect(() => read(join(left, right, { how: "left" }))).toThrow(/__proto__.*rename/i)
})

test("requires a known right-hand shape only for unmatched rows", () => {
  expect(read(join([{ k: 1 }], []))).toEqual([])
  expect(read(join([], [], { how: "left" }))).toEqual([])
  expect(() => read(join([{ k: 1 }], [], { how: "left" }))).toThrow(/schema.*select/i)
})

test.each([
  { cardinality: "one-to-one", left: [1, 2], right: [2, 1], pairs: [[0, 1], [1, 0]] },
  { cardinality: "one-to-many", left: [1, 2], right: [1, 2, 1], pairs: [[0, 0], [0, 2], [1, 1]] },
  { cardinality: "many-to-one", left: [1, 2, 1], right: [2, 1], pairs: [[0, 1], [1, 0], [2, 1]] },
  { cardinality: "many-to-many", left: [1, 2, 1], right: [1, 2, 1], pairs: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]] },
] as const)("$cardinality preserves pair order during a single pass", ({ cardinality, left, right, pairs }) => {
  const result = join(once(left.map((k, trip) => ({ k, trip }))), once(right.map((k, label) => ({ k, label }))),
    { cardinality })
  expect(read(result)).toEqual(pairs.map(([trip, label]) => ({ k: left[trip], trip, label })))
})

test("detects duplicate unmatched keys before a consumer asks for any rows", () => {
  const leftDuplicate = [{ k: 0 }, { k: { a: 1, b: 2 } }, { k: { b: 2, a: 1 } }]
  const rightDuplicate = [{ k: 0 }, { k: 2n }, { k: 2n }]
  for (const cardinality of ["one-to-one", "one-to-many"] as const) {
    expect(() => join(once(leftDuplicate), once([{ k: 0 }]), { cardinality })).toThrow(DataViolation)
  }
  for (const cardinality of ["one-to-one", "many-to-one"] as const) {
    expect(() => join(once([]), once(rightDuplicate), { cardinality })).toThrow(DataViolation)
  }
})

test("emits two pairs without reading the next left row or remaining right values", () => {
  function* left() {
    yield { k: 1, trip: "first" }
    throw new Error("The second left row was read")
  }
  const right = Array.from({ length: 256 }, (_, i) => ({
    k: 1,
    get label() {
      if (i > 1) throw new Error("An unrequested pair was materialized")
      return i
    },
  }))
  const [first, second] = read(Stream.take(join(left(), once(right)), 2))
  expect([first, second]).toEqual([{ k: 1, trip: "first", label: 0 }, { k: 1, trip: "first", label: 1 }])
})
