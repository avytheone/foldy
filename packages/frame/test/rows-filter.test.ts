import { expect, layer } from "@effect/vitest"
import { Filter, Frame, Rows } from "@foldy/frame"
import { Effect, Schema } from "effect"

class Late extends Filter("transit/Late", {
  requires: { delayMin: Schema.Number },
  where: $ => $.delayMin.gt(5),
}) { }

layer(Frame.local)("Rows.where", it => {
  it.effect("a named rule preserves order, row shape and plan capabilities", () => Effect.gen(function*() {
    const schema = Schema.Struct({ trip: Schema.String, delayMin: Schema.Number })
    const rows = [
      { trip: "a", delayMin: 8 }, { trip: "b", delayMin: 5 }, { trip: "c", delayMin: 9 }, { trip: "d", delayMin: 12 },
    ]
    const source = Frame.fromRows(rows, { schema }).pipe(Frame.limit(3))
    const onlyLate = Rows.where(Late)
    const named = source.pipe(onlyLate)
    const anonymous = source.pipe(Rows.where($ => $.delayMin.gt(5)))

    expect(yield* Frame.collect(named)).toEqual([rows[0], rows[2]])
    const night = { service: "night", delayMin: 11 }
    expect(yield* Frame.collect(Frame.fromRows([night, { service: "early", delayMin: 4 }]).pipe(onlyLate))).toEqual([night])

    const view = Frame.explain(named)
    const anonymousView = Frame.explain(anonymous)
    expect(view.nodes.find(node => node.kind === "filter")?.name).toBe("transit/Late")
    expect(view.requires).toContain("frame.filter")
    expect(view).toEqual({
      ...anonymousView,
      nodes: anonymousView.nodes.map(node => node.kind === "filter" ? { ...node, name: "transit/Late" } : node),
    })
  }))
})
