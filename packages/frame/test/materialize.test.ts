import { expect, layer } from "@effect/vitest"
import { Context, Effect, Option, Schema } from "effect"
import { Agg, Columns, Frame, Rows } from "@foldy/frame"

layer(Frame.local)("Materialized queries", it => {
  it.effect("shares decoded rows across reports without requiring the source service again", () => Effect.gen(function*() {
    class Prefix extends Context.Service<Prefix, string>()("test/materialize/Prefix") { }
    let decoded = 0
    const tag = Schema.String.pipe(Schema.middlewareDecoding(decode => Effect.gen(function*() {
      const id = yield* decode
      const prefix = yield* Prefix
      decoded++
      return Option.map(id, value => prefix + value)
    })))
    const events = Frame.fromRows([{ id: "a", n: 1 }, { id: "b", n: 2 }], { schema: Schema.Struct({ id: tag, n: Schema.Number }) })
    const snapshot = yield* Frame.materialize(events.pipe(Columns.derive($ => ({ hours: $.n.mul(2) })))).pipe(
      Effect.provideService(Prefix, "trip:"),
    )
    expect(yield* Frame.collect(snapshot.pipe(Rows.where($ => $.n.gt(1))))).toEqual([{ id: "trip:b", n: 2, hours: 4 }])
    expect(yield* Frame.collect(snapshot.pipe(Frame.summarize($ => ({ hours: Agg.sum($.hours) }))))).toEqual([{ hours: 6 }])
    expect(decoded).toBe(2)
  }))

  it.effect("invalidates both snapshots and derived reports when the scope closes", () => Effect.gen(function*() {
    const { snapshot, report } = yield* Effect.scoped(Effect.gen(function*() {
      const snapshot = yield* Frame.materialize(Frame.fromRows([{ id: 1 }]))
      const report = Frame.collect(snapshot.pipe(Frame.limit(1)))
      expect(yield* report).toEqual([{ id: 1 }])
      return { snapshot, report }
    }))
    expect((yield* Effect.flip(report))._tag).toBe("ExpiredMaterialization")
    expect((yield* Effect.flip(Frame.preview(snapshot, { rows: 0 })))._tag).toBe("ExpiredMaterialization")
  }))

  it.effect("freezes row membership and keeps outer snapshots alive when an inner scope closes", () => Effect.gen(function*() {
    const rows = [{ id: 1 }]
    const capture = Frame.materialize(Frame.fromRows(rows))
    const first = yield* capture
    rows.push({ id: 2 })
    const closed = yield* Effect.scoped(Effect.gen(function*() {
      const second = yield* capture
      expect(yield* Frame.collect(second)).toEqual([{ id: 1 }, { id: 2 }])
      return second
    }))
    expect((yield* Effect.flip(Frame.collect(closed)))._tag).toBe("ExpiredMaterialization")
    expect(yield* Frame.collect(first)).toEqual([{ id: 1 }])
  }))

  it.effect("preserves lookup names for a left join on an empty snapshot", () => Effect.gen(function*() {
    const source = Frame.fromRows([{ route: "M2", label: "Circle Line" }]).pipe(Frame.limit(0))
    const directory = yield* Frame.materialize(source)
    const report = Frame.fromRows([{ route: "T7" }]).pipe(
      Frame.join(directory, { on: ["route"], how: "left", cardinality: "many-to-one" }),
    )
    expect(yield* Frame.collect(report)).toEqual([{ route: "T7", label: null }])
  }))

  it.effect("a missing key value in a snapshot is not a plan error", () => Effect.gen(function*() {
    const open = Frame.fromRows<{ id?: string; label: string }>([{ label: "unnumbered" }])
    const before = yield* Frame.materialize(open)
    const after = Frame.fromRows([{ id: "a", label: "numbered" }])
    const changes = Frame.diff(before, after, { key: ["id"], compare: ["label"] })
    yield* Frame.check(changes)
    expect(yield* Effect.flip(Frame.collect(changes))).toMatchObject({ _tag: "DataViolation", rule: "missing-diff-key" })
  }))

  it.effect("reports schema and computation errors when creating the snapshot", () => Effect.gen(function*() {
    const invalid = Frame.fromRows([{ n: NaN }], { schema: Schema.Struct({ n: Schema.Finite }) })
    expect(yield* Effect.flip(Frame.materialize(invalid))).toBeInstanceOf(Schema.SchemaError)
    const broken = Frame.fromRows([{ n: 2 }, { n: 0 }]).pipe(Columns.select($ => ({ minutes: $.n.div($.n) })))
    expect((yield* Effect.flip(Frame.materialize(broken)))._tag).toBe("DataViolation")
  }))
})
