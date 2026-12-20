import { Frame } from "@foldy/frame"
import { Effect, type Types } from "effect"
import { dual } from "effect/Function"

export interface ColumnProfile {
  readonly known: number
  readonly missing: number
  readonly missingRate: number | null
  readonly distinctKnown: number
  readonly duplicates: number
}

export interface Profile<K extends string = string> {
  readonly scope: "all"
  readonly missingPolicy: "nullish"
  readonly rows: number
  readonly columns: Readonly<Record<K, ColumnProfile>>
}

type Cell = string | number | boolean | bigint | null | undefined
type Field<A> = Extract<keyof A, string>
type ScalarKey<A> = {
  [K in Field<A>]-?: unknown extends A[K] ? never : [A[K]] extends [Cell] ? K : never
}[Field<A>]
type Names<K extends string = string> = readonly [K, ...K[]]
// One runtime name cannot promise an entire union of columns in the result.
type Fixed<F extends Names> = number extends F["length"] ? never : true extends Types.IsUnion<F> ? never : {
  [I in keyof F]: string extends F[I] ? never : true extends Types.IsUnion<F[I]> ? never : F[I]
}
type Measured<F extends Names, E, R> = Effect.Effect<Profile<F[number]>, E | Frame.Failure, R | Frame.Executor>

const isCount = (value: number | undefined, max = Number.MAX_SAFE_INTEGER): value is number =>
  value !== undefined && Number.isSafeInteger(value) && value >= 0 && value <= max

const invalidSummary = () => new Frame.ExecutionFailed({ cause: new Error("Expected one row of consistent profile counts") })

/** Measure all requested fields in one global summary. Only its single result row is collected. */
export const profile: {
  <const F extends Names>(...fields: F & Fixed<F>):
    <A extends object, E, R>(input: Frame<A, E, R> & ([F[number]] extends [ScalarKey<NoInfer<A>>] ? unknown : never)) =>
      Measured<F, E, R>
  <A extends object, E, R, const F extends Names<ScalarKey<NoInfer<A>>>>(
    input: Frame<A, E, R>, ...fields: F & Fixed<F>
  ): Measured<F, E, R>
} = dual(args => typeof args[0] === "object" && args[0] !== null, Effect.fn("Quality.profile")(function*<E, R>(
  input: Frame<Record<string, Cell>, E, R>, ...fields: string[]
): Effect.fn.Return<Profile, E | Frame.Failure, R | Frame.Executor> {
  if (!fields.length || fields.some(name => typeof name !== "string" || !name.length) || new Set(fields).size !== fields.length) {
    return yield* new Frame.InvalidPlan({ message: "Quality.profile requires one or more distinct non-empty field names" })
  }
  // Aggregate aliases use separate slots in a new projection. No input name becomes a generated key.
  const slots = fields.map((name, i) => ({ name, known: "k" + i, distinct: "d" + i }))
  const summary = Frame.summarize(input, $ => {
    const totals: Record<string, Frame.Expr<number, "group">> = { rows: Frame.count() }
    for (const { name, known, distinct } of slots) {
      const field = $[name]!
      totals[known] = Frame.countWhere(field.isNotNull())
      totals[distinct] = Frame.nUnique(field)
    }
    return totals
  })
  const result = yield* Frame.collect(summary, { maxRows: 1 })
  const totals = result[0]
  if (result.length !== 1 || !totals || !isCount(totals.rows)) return yield* invalidSummary()
  const rows = totals.rows
  const columns: [string, ColumnProfile][] = []
  for (const slot of slots) {
    const known = totals[slot.known], distinctKnown = totals[slot.distinct]
    if (!isCount(known, rows) || !isCount(distinctKnown, known) || (known > 0 && distinctKnown === 0)) {
      return yield* invalidSummary()
    }
    const missing = rows - known
    columns.push([slot.name, {
      known, missing, missingRate: rows === 0 ? null : missing / rows,
      distinctKnown, duplicates: known - distinctKnown,
    }])
  }
  return { scope: "all", missingPolicy: "nullish", rows, columns: Object.fromEntries(columns) }
}))
