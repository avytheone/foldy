import { describe, expect, layer, test } from "@effect/vitest"
import { Context, Effect, Option, Schema, SchemaIssue } from "effect"
import { Frame } from "@foldy/frame"

test("the package keeps table operations flat and scalar families separate", async () => {
  const api = await import("@foldy/frame")
  expect(Object.keys(api).sort()).toEqual(["Frame", "Num", "Text", "Time"])
  expect(Object.keys(api.Num)).toEqual(["abs"])
  expect(Object.keys(api.Text).sort()).toEqual(["lower", "trim", "upper"])
  expect(Object.keys(api.Time).sort()).toEqual(["localDate", "parseDate", "parseInstant"])
  for (const name of ["Rows", "Columns", "Index", "Agg", "Expr", "Series", "Target", "Sink", "Num", "Text", "Time"]) {
    expect(Frame).not.toHaveProperty(name)
  }
})

type Arrival = { readonly id: string; readonly delayMin: number | null }
const arrivals: ReadonlyArray<Arrival> = [
  { id: "b", delayMin: 9 }, { id: "d", delayMin: null }, { id: "c", delayMin: 5 },
  { id: "a", delayMin: 9 }, { id: "e", delayMin: 0 },
]
const lateArrivals = <E, R>(input: Frame<Arrival, E, R>, thresholdMin: number) => input.pipe(
  Frame.requireValues("delayMin"),
  Frame.where($ => $.delayMin.gt(thresholdMin)),
  Frame.orderBy($ => [$.delayMin.desc(), $.id.asc()]),
)

layer(Frame.local)("Frame.local", it => {
  describe("Delay report", () => {
    it.effect.each([
      { order: "original", rows: arrivals },
      { order: "reversed", rows: arrivals.toReversed() },
    ])("breaks ties on record ID for the two largest delays in $order order", ({ rows }) => Effect.gen(function*() {
      const plan = lateArrivals(Frame.fromRows(rows), 5)
      expect(yield* Frame.preview(plan, { rows: 2 })).toEqual([
        { id: "a", delayMin: 9 }, { id: "b", delayMin: 9 },
      ])
    }))

    it.effect("truncates previews and refuses partial bounded collections", () => Effect.gen(function*() {
      const plan = lateArrivals(Frame.fromRows(arrivals), 5)
      expect(yield* Frame.preview(plan, { rows: 1 })).toEqual([{ id: "a", delayMin: 9 }])
      const overflow = yield* Effect.flip(Frame.collect(plan, { maxRows: 1 }))
      expect(overflow).toMatchObject({ _tag: "OutputLimitExceeded", maxRows: 1 })
      expect(yield* Frame.collect(plan, { maxRows: 2 })).toHaveLength(2)
      expect(yield* Frame.collect(plan.pipe(Frame.limit(1)), { maxRows: 1 })).toEqual([{ id: "a", delayMin: 9 }])
    }))

    it.effect("leaves the source unchanged and places missing values last in both directions", () => Effect.gen(function*() {
      const source = Frame.fromRows(Object.freeze([...arrivals]))
      const ids = { asc: ["e", "c", "a", "b", "d"], desc: ["a", "b", "c", "e", "d"] }
      for (const direction of ["asc", "desc"] as const) {
        const sorted = source.pipe(Frame.orderBy($ => [$.delayMin[direction](), $.id.asc()]))
        expect((yield* Frame.collect(sorted)).map(r => r.id)).toEqual(ids[direction])
      }
      expect(yield* Frame.collect(source)).toEqual(arrivals)
    }))

    it.effect("derives from original cells and projects only selected columns", () => Effect.gen(function*() {
      const source = Frame.fromRows([{ label: "old", minutes: 8 }])
      const renamed = source.pipe(
        Frame.derive($ => ({ label: Frame.literal("new"), original: $.label, late: $.minutes.gt(5) })),
        Frame.select($ => ({ shown: $.label, was: $.original, alert: $.late })),
      )
      expect(yield* Frame.collect(renamed)).toEqual([{ shown: "new", was: "old", alert: true }])
      expect(yield* Frame.collect(source)).toEqual([{ label: "old", minutes: 8 }])
    }))

    it.effect("keeps existing plans intact after changing the column list", () => Effect.gen(function*() {
      const source = Frame.fromRows([{ id: "a" }])
      const columns = { shift: Frame.literal<string>("morning") }
      const morning = source.pipe(Frame.select(() => columns))
      columns.shift = Frame.literal("evening")
      const evening = source.pipe(Frame.derive(() => columns))
      columns.shift = Frame.literal("night")

      expect(yield* Frame.collect(morning)).toEqual([{ shift: "morning" }])
      expect(yield* Frame.collect(evening)).toEqual([{ id: "a", shift: "evening" }])
    }))

    it.effect("preserves sort keys when the caller mutates the original list", () => Effect.gen(function*() {
      const source = Frame.fromRows([{ id: "b" }, { id: "a" }])
      const keys: [Frame.SortKey] = [Frame.literal(0).asc()]
      const byId = source.pipe(Frame.orderBy($ => {
        keys[0] = $.id.asc()
        return keys
      }))
      keys[0] = Frame.literal(0).asc()
      expect(yield* Frame.collect(byId)).toEqual([{ id: "a" }, { id: "b" }])
    }))
  })

  describe("Reads and failures", () => {
    it.effect("rejects NaN sort keys instead of treating them as equal to every number", () => Effect.gen(function*() {
      const source = Frame.fromRows([{ n: 9 }, { n: NaN }, { n: 1 }])
      for (const direction of ["asc", "desc"] as const) {
        const sorted = source.pipe(Frame.orderBy($ => [$.n[direction]()]))
        const result = yield* Effect.flip(Frame.preview(sorted, { rows: 1 }))
        expect(result).toMatchObject({ _tag: "DataViolation", rule: "unordered-sort-key" })
      }
    }))

    it.effect("builds the plan and effect lazily and stops after the requested unsorted prefix", () => Effect.gen(function*() {
      let reads = 0
      const rows = [{ get n() { reads++; return 1 } }, { get n() { reads++; return 2 } }]
      const plan = Frame.fromRows(rows).pipe(Frame.select($ => ({ value: $.n })))
      const readOne = Frame.preview(plan, { rows: 1 })
      expect(reads).toBe(0)
      expect(yield* readOne).toEqual([{ value: 1 }])
      expect(reads).toBe(1)
      expect(yield* Frame.preview(plan, { rows: 0 })).toEqual([])
      expect(reads).toBe(1)
    }))

    it.effect("accepts empty typed arrays with or without a schema", () => Effect.gen(function*() {
      const Row = Schema.Struct({ id: Schema.String, delayMin: Schema.NullOr(Schema.Finite) })
      for (const empty of [Frame.fromRows<Arrival>([]), Frame.fromRows([], { schema: Row })]) {
        expect(yield* Frame.collect(lateArrivals(empty, 5), { maxRows: 0 })).toEqual([])
      }
      const one = Frame.fromRows([{ id: "a" }])
      const result = yield* Effect.flip(Frame.collect(one, { maxRows: 0 }))
      expect(result._tag).toBe("OutputLimitExceeded")
    }))

    it.effect("detects invalid source rows even when the report would exclude them", () => Effect.gen(function*() {
      const Row = Schema.Struct({ n: Schema.Finite })
      const plan = Frame.fromRows([{ n: 1 }, { n: Infinity }], { schema: Row }).pipe(Frame.limit(1))
      const result = yield* Effect.flip(Frame.collect(plan))
      expect(result).toBeInstanceOf(Schema.SchemaError)
    }))

    it.effect("checks without decoder services and resolves them separately for each run", () => Effect.gen(function*() {
      class Admission extends Context.Service<Admission, { readonly max: number }>()("test/Admission") { }
      const Row = Schema.Struct({ n: Schema.Number }).pipe(
        Schema.middlewareDecoding(decode => Effect.gen(function*() {
          const row = yield* decode
          const { max } = yield* Admission
          if (Option.isSome(row) && row.value.n > max) {
            return yield* Effect.fail(new SchemaIssue.InvalidValue({ message: `n exceeds ${max}` }))
          }
          return row
        })),
      )
      const plan = Frame.fromRows([{ n: 5 }], { schema: Row }).pipe(Frame.select($ => ({ value: $.n })))
      yield* Frame.check(plan)
      const read = Frame.collect(plan)
      expect(yield* Effect.provideService(read, Admission, { max: 5 })).toEqual([{ value: 5 }])
      const denied = yield* Effect.flip(Effect.provideService(read, Admission, { max: 4 }))
      expect(denied).toBeInstanceOf(Schema.SchemaError)
    }))

    it.effect.each([-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("rejects invalid limit %s before reading", n => Effect.gen(function*() {
      const row = { get n(): number { throw new Error("unexpected source read") } }
      const source = Frame.fromRows([row], { schema: Schema.Struct({ n: Schema.Number }) })
      for (const read of [Frame.preview(source, { rows: n }), Frame.collect(source, { maxRows: n }), Frame.collect(source.pipe(Frame.limit(n)))]) {
        const result = yield* Effect.flip(read)
        expect(result._tag).toBe("InvalidPlan")
      }
    }))

    it.effect("rejects foreign expressions even with the same column name", () => Effect.gen(function*() {
      let borrowed: Frame.Expr<number> = Frame.literal(0)
      const first = Frame.fromRows([{ n: 8 }])
      first.pipe(Frame.select($ => {
        borrowed = $.n
        return { n: borrowed }
      }))
      const second = Frame.fromRows([{ n: 1 }]).pipe(Frame.where($ => $.n.eq(borrowed)))
      const result = yield* Effect.flip(Frame.collect(second))
      expect(result._tag).toBe("InvalidPlan")
    }))
  })

  it.effect("distinguishes an unknown predicate from false in filters", () => Effect.gen(function*() {
    const input = Frame.fromRows<{ a: boolean | null; b: boolean | null }>([
      { a: null, b: false }, { a: null, b: true }, { a: null, b: null }, { a: true, b: false },
    ])
    const flags = input.pipe(Frame.select($ => ({
      both: $.a.and($.b), either: $.a.or($.b), same: $.a.eq($.b), known: $.a.isNotNull(),
    })))
    expect(yield* Frame.collect(flags)).toEqual([
      { both: false, either: null, same: null, known: false },
      { both: null, either: true, same: null, known: false },
      { both: null, either: null, same: null, known: false },
      { both: false, either: true, same: false, known: true },
    ])
    expect(yield* Frame.collect(flags.pipe(Frame.where($ => $.either)))).toHaveLength(2)
  }))
})
