import { expect, it } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Context, Effect } from "effect"
import { executeLocal, checkLocal } from "../src/internal/local.ts"
import { makeFields } from "../src/expr.ts"
import type { Operation, Plan } from "../src/internal/plan.ts"

const source = <E, R>(read: Effect.Effect<ReadonlyArray<object>, E, R>): Plan<E, R> =>
({ _tag: "Rows", scope: Symbol(), read })

const step = <E, R>(input: Plan<E, R>, operation: Operation): Plan<E, R> =>
({ _tag: "Step", scope: Symbol(), input, operation })

const collect = { _tag: "Collect", maxRows: undefined } as const

class Journal extends Context.Service<Journal, ReadonlyArray<object>>()("frame/test/Journal") { }

it.effect("checks errors after limit(0) without requesting the source service", () => Effect.gen(function*() {
  let reads = 0
  const input = source(Effect.tap(Journal, () => Effect.sync(() => { reads++ })))
  const empty = step(input, { _tag: "Limit", rows: 0 })
  const invalid = step(empty, {
    _tag: "Select", columns: [["n", makeFields<{ n: number }>(input.scope).n]],
  })

  yield* checkLocal(empty)
  const checked = yield* Effect.flip(checkLocal(invalid))
  const executed = yield* Effect.flip(Effect.provideService(
    executeLocal(invalid, { _tag: "Preview", rows: 0 }), Journal, [],
  ))
  for (const result of [checked, executed]) {
    expect(result._tag).toBe("InvalidPlan")
  }
  expect(reads).toBe(0)
}))

it.effect("stops reading at the limit even if the next filter drops the last row", () => Effect.gen(function*() {
  const first = Object.freeze({ n: 1 })
  const input = source(Effect.succeed([
    first, { n: 0 }, { get n(): number { throw new Error("must not evaluate the next row") } },
  ]))
  const limited = step(input, { _tag: "Limit", rows: 2 })
  const fields = makeFields<{ n: number }>(limited.scope)
  const filtered = step(limited, { _tag: "Filter", predicate: fields.n.gt(0) })
  const query = executeLocal(filtered, collect)
  for (let run = 0; run < 2; run++) {
    const result = yield* query
    expect(result).toHaveLength(1)
    expect(result[0]).toBe(first)
  }
}))

it.effect("stops collection at the first excess result row", () => Effect.gen(function*() {
  const visited: number[] = []
  const input = source(Effect.succeed([0, 1, 2, 3].map(n => ({ get n() { visited.push(n); return n } }))))
  const plan = step(input, { _tag: "Filter", predicate: makeFields<{ n: number }>(input.scope).n.gt(0) })
  const result = yield* Effect.flip(executeLocal(plan, { _tag: "Collect", maxRows: 1 }))

  expect(result).toMatchObject({ _tag: "OutputLimitExceeded", maxRows: 1 })
  expect(visited).toEqual([0, 1, 2])
}))

it.effect("orders only preceding output rows and evaluates each sort key once per row", () => Effect.gen(function*() {
  const reads = { score: 0, tie: 0 }
  const ranked = (id: string, score: number | null, tie: number) => Object.freeze({
    id, get score() { reads.score++; return score }, get tie() { reads.tie++; return tie },
  })
  const rows = Object.freeze([
    ranked("null", null, 0), ranked("b", 3, 2), ranked("a", 3, 1),
    { id: "missing", get tie() { reads.tie++; return 1 } }, ranked("c", 9, 0),
  ])
  const input = source(Effect.succeed(rows))
  const order = (plan: Plan<never, never>) => {
    const $ = makeFields<{ score: number | null; tie: number }>(plan.scope)
    return step(plan, { _tag: "OrderBy", keys: [$.score.desc(), $.tie.asc()] })
  }

  const early = yield* executeLocal(order(step(input, { _tag: "Limit", rows: 3 })), collect)
  expect(early.map(row => "id" in row ? row.id : undefined)).toEqual(["a", "b", "null"])
  expect(reads).toEqual({ score: 3, tie: 3 })
  reads.score = reads.tie = 0

  const late = yield* executeLocal(step(order(input), { _tag: "Limit", rows: 4 }), collect)
  expect(late.map(row => "id" in row ? row.id : undefined)).toEqual(["c", "a", "b", "null"])
  expect(reads).toEqual({ score: 4, tie: 5 })
}))

it.effect("handles __proto__ as a column without altering the prototype or inheriting a value", () => Effect.gen(function*() {
  const row = Object.freeze({ n: 3, ["__proto__"]: "old" })
  const input = source(Effect.succeed([row, { n: 4 }]))
  const required = step(input, { _tag: "RequireValues", fields: ["__proto__"] })
  const $ = makeFields<typeof row>(required.scope)
  const derived = step(required, {
    _tag: "Derive", columns: [["__proto__", Frame.literal("new")], ["before", $.__proto__]],
  })
  const fields = makeFields<{ __proto__: string; before: string }>(derived.scope)
  const selected = step(derived, {
    _tag: "Select", columns: [["__proto__", fields.__proto__], ["before", fields.before]],
  })
  const result = yield* executeLocal(selected, collect)

  expect(result).toEqual([{ ["__proto__"]: "new", before: "old" }])
  expect(row.__proto__).toBe("old")
}))

it.effect("preserves source errors and separates invalid data from property read failures", () => Effect.gen(function*() {
  const sourceFailure = new Error("source failure")
  const failed = yield* Effect.flip(executeLocal(source(Effect.fail(sourceFailure)), collect))
  expect(failed).toBe(sourceFailure)

  const accessFailure = new Error("column access failure")
  const divide = (row: { n: number }) => {
    const input = source(Effect.succeed([row]))
    const n = makeFields<typeof row>(input.scope).n
    return executeLocal(step(input, { _tag: "Select", columns: [["quotient", Frame.literal(1).div(n)]] }), collect)
  }
  const invalid = yield* Effect.flip(divide({ n: 0 }))
  expect(invalid._tag).toBe("DataViolation")
  const inaccessible = yield* Effect.flip(divide({ get n(): number { throw accessFailure } }))
  expect(inaccessible._tag === "ExecutionFailed" && inaccessible.cause).toBe(accessFailure)
}))

it.effect("executes deep pipelines without per-step stack growth", () => Effect.gen(function*() {
  let plan = source(Effect.succeed([{ n: 7 }]))
  for (let i = 0; i < 15_000; i++) plan = step(plan, { _tag: "RequireValues", fields: ["n"] })
  expect(yield* executeLocal(plan, collect)).toEqual([{ n: 7 }])
}))
