import { layer } from "@effect/vitest"
import { Agg, Columns, type Expr, Frame, Rows } from "@foldy/frame"
import { Effect, Option, Schema, Stream } from "effect"
import { expect, expectTypeOf } from "vitest"
import { pca, type PcaOptions, project } from "../src/pca.ts"

const signs = [-1, 1] as const
const scaling = {
  scale: { method: "z-score", ddof: 1 },
  orient: { rule: "first-significant-loading", tolerance: 1e-8 },
  onConstant: "reject",
} as const

interface Point { readonly id: string; readonly x: number; readonly y: number }
const points = {
  ...scaling,
  columns: $ => ({ x: $.x, y: $.y }),
  rowOrder: ["id"],
  axes: ["PC1", "PC2"],
} satisfies PcaOptions<Point, "x" | "y", "PC1" | "PC2">

type Clip = {
  readonly clipId: string
  readonly site: "roadside" | "reed-bed"
  readonly roadBandDb: number
  readonly reedCallsPerMin: number
  readonly spectralCentroidHz: number
  readonly dynamicRangeDb: number
}
const acoustics = {
  ...scaling,
  columns: $ => ({
    roadBandDb: $.roadBandDb,
    reedCallsPerMin: $.reedCallsPerMin,
    spectralCentroidHz: $.spectralCentroidHz,
    dynamicRangeDb: $.dynamicRangeDb,
  }),
  rowOrder: ["clipId"],
  axes: ["PC1", "PC2", "PC3"],
} satisfies PcaOptions<Clip, "roadBandDb" | "reedCallsPerMin" | "spectralCentroidHz" | "dynamicRangeDb", "PC1" | "PC2" | "PC3">

layer(Frame.local)("PCA", it => {
  it.effect("StatsError preserves the cause of a feature selection failure", () => Effect.gen(function*() {
    const snapshot = yield* Frame.materialize(Frame.fromRows<Point>([]))
    const fault = new Error("unavailable feature")
    const failure = yield* snapshot.pipe(pca({
      ...points, columns: () => { throw fault },
    }), Effect.flip)
    expect(failure).toMatchObject({ _tag: "StatsError", cause: fault })
  }))

  it.effect("separates road and reeds but cannot distinguish the second and third axes", () => Effect.gen(function*() {
    let decodes = 0
    const schema = Schema.Struct({
      clipId: Schema.String.pipe(Schema.middlewareDecoding(parse => Effect.gen(function*() {
        const id = yield* parse
        decodes++
        return Option.map(id, String)
      }))),
      site: Schema.Literals(["roadside", "reed-bed"]),
      roadBandDb: Schema.Finite,
      reedCallsPerMin: Schema.Finite,
      spectralCentroidHz: Schema.Finite,
      dynamicRangeDb: Schema.Finite,
    })
    const clips: Array<Clip> = signs.flatMap(x => signs.flatMap(y => signs.map(z => ({
      clipId: `${x}/${y}/${z}`,
      site: x > 0 ? "roadside" : "reed-bed",
      roadBandDb: 50 + 10 * x,
      reedCallsPerMin: 4 - x,
      spectralCentroidHz: 1000 + 100 * y,
      dynamicRangeDb: 20 + z,
    }))))
    const survey = yield* Frame.materialize(Frame.fromRows(clips, { schema }).pipe(Rows.orderBy($ => [$.clipId.asc()])))
    const fit = yield* pca(survey, acoustics)
    const { PC1, PC2, PC3 } = fit.axes
    expect(PC1.eigenvalue).toBeCloseTo(2, 13)
    expect(PC2.eigenvalue).toBeCloseTo(1, 13)
    expect(PC3.eigenvalue).toBeCloseTo(1, 13)
    expect(fit.spectrum[3]).toBeCloseTo(0, 13)
    expect(PC1.loadings.roadBandDb).toBeCloseTo(Math.SQRT1_2, 13)
    expect(PC1.loadings.reedCallsPerMin).toBeCloseTo(-Math.SQRT1_2, 13)
    expect(PC2.eigenvalue - PC3.eigenvalue).toBeLessThanOrEqual(1e-8 * PC1.eigenvalue)

    const projected = project(fit, survey, { axes: ["PC1"] })
    const sites = yield* Frame.collect(projected.pipe(
      Frame.groupBy($ => ({ site: $.site })),
      Frame.summarize($ => ({ clips: Agg.count(), meanPC1: Agg.mean($.PC1) })),
      Rows.orderBy($ => [$.meanPC1.desc(), $.site.asc()]),
    ))
    expect(sites.map(({ site, clips }) => ({ site, clips }))).toEqual([{ site: "roadside", clips: 4 }, { site: "reed-bed", clips: 4 }])
    expect(sites[0]!.meanPC1).toBeCloseTo(Math.sqrt(7 / 4), 13)
    expect(sites[1]!.meanPC1).toBeCloseTo(-Math.sqrt(7 / 4), 13)
    expect(decodes).toBe(8)
  }))

  it.effect("equal eigenvalues make the first axis ambiguous", () => Effect.gen(function*() {
    const clips: Array<Clip> = signs.flatMap(x => signs.flatMap(y => signs.flatMap(z => signs.map(w => ({
      clipId: `${x}/${y}/${z}/${w}`,
      site: x > 0 ? "roadside" : "reed-bed",
      roadBandDb: x,
      reedCallsPerMin: y,
      spectralCentroidHz: z,
      dynamicRangeDb: w,
    })))))
    const fit = yield* pca(yield* Frame.materialize(Frame.fromRows(clips)), acoustics)
    for (const eigenvalue of fit.spectrum) expect(eigenvalue).toBeCloseTo(1, 13)
  }))

  it.effect("rotations reconstruct a dense correlation matrix independently of snapshot row order", () => Effect.gen(function*() {
    const rows = signs.flatMap(a => signs.flatMap(b => signs.map(c => ({
      id: `${a}/${b}/${c}`, x: a, y: a + b, z: a + 2 * b + c,
    }))))
    const options = {
      ...scaling, rowOrder: ["id"], axes: ["p", "q", "r"], columns: $ => ({ x: $.x, y: $.y, z: $.z }),
    } satisfies PcaOptions<(typeof rows)[number], "x" | "y" | "z", "p" | "q" | "r">
    const first = yield* pca(yield* Frame.materialize(Frame.fromRows(rows)), options)
    const second = yield* pca(yield* Frame.materialize(Frame.fromRows(rows.toReversed())), options)
    expect(first.axes).toEqual(second.axes)
    const axes = Object.values(first.axes)
    const names = ["x", "y", "z"] as const
    const expected = [[1, 1 / Math.sqrt(2), 1 / Math.sqrt(6)], [1 / Math.sqrt(2), 1, 3 / Math.sqrt(12)], [1 / Math.sqrt(6), 3 / Math.sqrt(12), 1]]
    for (const [i, x] of names.entries()) {
      for (const [j, y] of names.entries()) {
        const actual = axes.reduce((sum, { eigenvalue, loadings }) => sum + eigenvalue * loadings[x] * loadings[y], 0)
        expect(actual).toBeCloseTo(expected[i]![j]!, 13)
      }
    }
  }))

  it.effect("projects a different snapshot with the fitted ddof and expressions onto the requested axis", () => Effect.gen(function*() {
    const fit = yield* Effect.scoped(Effect.gen(function*() {
      const train = yield* Frame.materialize(Frame.fromRows<Point>(signs.flatMap(x => signs.map(y => ({
        id: `${x}/${y}`, x: 40 + x * 10, y,
      })))))
      return yield* pca(train, {
        ...points,
        columns: $ => ({ hours: $.x.div(2), y: $.y }),
        scale: { method: "z-score", ddof: 0 },
      })
    }))
    // The independent y feature has zero PC1 loading; computing PC2 would touch y in each row.
    const target = [{ id: "z", x: 60, y: NaN, label: "Z" }, { id: "a", x: 10, y: NaN, label: "A" }]
    const other = yield* Frame.materialize(Frame.fromRows(target))
    const rows = yield* Frame.collect(project(fit, other, { axes: ["PC1"] }))
    expectTypeOf<(typeof rows)[number]["label"]>().toEqualTypeOf<string>()
    expectTypeOf<"PC2" extends keyof (typeof rows)[number] ? true : false>().toEqualTypeOf<false>()
    expect(rows).toEqual([{ ...target[0], PC1: 2 }, { ...target[1], PC1: -3 }])
    const failed = yield* Effect.flip(Frame.collect(project(fit, other, { axes: ["PC2"] })))
    expect(failed).toMatchObject({ _tag: "DataViolation", rule: "finite-projection-binding", message: expect.stringContaining('"y"') })
  }))

  it.effect("distinguishes adjacent large values and extreme finite scales", () => Effect.gen(function*() {
    const base = 2 ** 900
    const step = 2 ** 848
    const input = yield* Frame.materialize(Frame.fromRows([
      { id: "a", x: base, y: -Number.MAX_VALUE, z: 0 },
      { id: "b", x: base + step, y: Number.MAX_VALUE, z: Number.MIN_VALUE },
    ]))
    const fit = yield* pca(input, { ...points, columns: $ => ({ x: $.x, y: $.y, z: $.z }) })
    expect(fit.axes.PC1.eigenvalue).toBeCloseTo(3, 13)
    const projected = yield* Frame.collect(project(fit, input, { axes: ["PC1"] }))
    expect(projected[0]!.PC1).toBeCloseTo(-Math.sqrt(3 / 2), 13)
    expect(projected[1]!.PC1).toBeCloseTo(Math.sqrt(3 / 2), 13)
  }))

  it.effect("fits and applies the same expression consistently on an exact snapshot", () => Effect.gen(function*() {
    const base = 2 ** 53
    const input = yield* Frame.materialize(Frame.fromRows([{ id: "a", x: base }, { id: "b", x: base + 2 }]).pipe(
      Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
    ))
    const fit = yield* pca(input, {
      ...scaling, rowOrder: ["id"], axes: ["PC1"], columns: $ => ({ x: $.x.add(1).sub(base) }),
    })
    const projected = yield* Frame.collect(project(fit, input, { axes: ["PC1"] }))
    expect(projected[0]!.PC1).toBeCloseTo(-Math.SQRT1_2, 13)
    expect(projected[1]!.PC1).toBeCloseTo(Math.SQRT1_2, 13)
  }))

  it.effect("orients the first significant loading even if the first field has zero loading", () => Effect.gen(function*() {
    const data = signs.flatMap(x => signs.map(y => ({ id: `${x}/${y}`, x, y: -y, z: y })))
    const snapshot = yield* Frame.materialize(Frame.fromRows(data))
    const fit = yield* pca(snapshot, { ...points, columns: $ => ({ x: $.x, y: $.y, z: $.z }) })
    expect(fit.axes.PC1.loadings.x).toBeCloseTo(0, 13)
    expect(fit.axes.PC1.loadings.y).toBeCloseTo(Math.SQRT1_2, 13)
    expect(fit.axes.PC1.loadings.z).toBeCloseTo(-Math.SQRT1_2, 13)
    const failed = yield* Effect.flip(pca(snapshot, {
      ...points, columns: $ => ({ x: $.x, y: $.y, z: $.z }), orient: { ...points.orient, tolerance: 0.75 },
    }))
    expect(failed).toMatchObject({ _tag: "StatsError", message: expect.stringContaining("orientation tolerance") })
  }))

  it.effect("rejects constants, NaN, duplicate rowOrder and insufficient rows", () => Effect.gen(function*() {
    for (const { rows, message } of [
      { rows: [{ id: "a", x: 2, y: 1 }, { id: "b", x: 2, y: 2 }], message: 'constant feature "x"' },
      { rows: [{ id: "a", x: NaN, y: 1 }, { id: "b", x: 2, y: 2 }], message: "finite numeric values" },
      { rows: [{ id: "a", x: 1, y: 1 }, { id: "a", x: 2, y: 2 }], message: "uniquely identify" },
      { rows: [{ id: "a", x: 1, y: 1 }], message: "at least two rows" },
    ]) {
      const input = yield* Frame.materialize(Frame.fromRows<Point>(rows))
      const failed = yield* Effect.flip(pca(input, points))
      expect(failed).toMatchObject({ _tag: "StatsError", message: expect.stringContaining(message) })
    }
  }))

  it.effect("preserves a same-named input column even when type information is erased", () => Effect.gen(function*() {
    const data = [{ id: "a", x: 1, y: 1, PC1: "recorded" }, { id: "b", x: 2, y: 2, PC1: "recorded" }]
    const input = yield* Frame.materialize(Frame.fromRows<Point>(data))
    const fit = yield* pca(input, points)
    const failed = yield* Effect.flip(Frame.collect(project(fit, input, { axes: ["PC1"] })))
    expect(failed).toMatchObject({ _tag: "DataViolation", rule: "projection-column-collision", message: expect.stringContaining("already exists") })
  }))

  it.effect("preserves fields on an empty right branch and shows its input in explain", () => Effect.gen(function*() {
    const train = yield* Frame.materialize(Frame.fromRows([{ id: "a", x: 1, y: 1 }, { id: "b", x: 2, y: 2 }]))
    const fit = yield* pca(train, points)
    const schema = Schema.Struct({ id: Schema.String, x: Schema.Number, y: Schema.Number })
    const right = project(fit, Frame.fromStream(Stream.empty, { schema }).pipe(Frame.limit(1)), { axes: ["PC1"] })
    const joined = Frame.fromRows([{ id: "miss" }]).pipe(Frame.join(right, { on: ["id"], how: "left", cardinality: "many-to-one" }))
    yield* Frame.check(joined)
    expect(yield* Frame.collect(joined)).toEqual([{ id: "miss", x: null, y: null, PC1: null }])
    const plan = Frame.explain(joined)
    const join = plan.nodes.find(node => node.id === plan.root)!
    const projection = plan.nodes.find(node => node.id === join.inputs[1])!
    const limited = plan.nodes.find(node => node.id === projection.inputs[0])!
    expect(projection.fields).toEqual(["id", "x", "y", "PC1"])
    expect(limited.kind).toBe("limit")
    expect(plan.nodes.find(node => node.id === limited.inputs[0])?.kind).toBe("fromStream")
  }))

  it.effect("validates input plans and snapshot lifetime before reading the projection", () => Effect.gen(function*() {
    const rows = Frame.fromRows([{ id: "a", x: 1, y: 1 }, { id: "b", x: 2, y: 2 }])
    const [fit, closed] = yield* Effect.scoped(Effect.gen(function*() {
      const snapshot = yield* Frame.materialize(rows)
      const fit = yield* pca(snapshot, points)
      const projected = project(fit, snapshot, { axes: ["PC1"] })
      yield* Frame.check(projected)
      expect(yield* Frame.collect(projected)).toHaveLength(2)
      return [fit, projected] as const
    }))
    const invalid = project(fit, rows.pipe(Frame.limit(-1)), { axes: ["PC1"] })
    expect(yield* Effect.flip(Frame.check(invalid))).toMatchObject({ _tag: "InvalidPlan", message: expect.stringContaining("limit") })
    let foreign: Expr<number> | undefined
    rows.pipe(Columns.select($ => {
      foreign = $.x
      return { x: $.x }
    }))
    const misbound = project(fit, rows, { axes: ["PC1"], columns: $ => ({ x: foreign!, y: $.y }) })
    expect(yield* Effect.flip(Frame.check(misbound))).toMatchObject({
      _tag: "InvalidPlan", message: expect.stringContaining("different frame"),
    })
    expect(yield* Effect.flip(Frame.check(closed))).toMatchObject({ _tag: "ExpiredMaterialization" })
    expect(yield* Effect.flip(Frame.collect(closed))).toMatchObject({ _tag: "ExpiredMaterialization" })
  }))

  it.effect("rejects a declared field collision even on empty input with erased types", () => Effect.gen(function*() {
    const train = yield* Frame.materialize(Frame.fromRows([{ id: "a", x: 1, y: 1 }, { id: "b", x: 2, y: 2 }]))
    const fit = yield* pca(train, points)
    const schema = Schema.Struct({ id: Schema.String, x: Schema.Number, y: Schema.Number, PC1: Schema.String })
    const erased: Frame<Point, Schema.SchemaError> = Frame.fromRows([], { schema })
    const projected = project(fit, erased, { axes: ["PC1"] })
    expect(yield* Effect.flip(Frame.check(projected))).toMatchObject({ _tag: "InvalidPlan", message: expect.stringContaining('"PC1" already exists') })
    expect(yield* Effect.flip(Frame.collect(projected))).toMatchObject({ _tag: "InvalidPlan" })
  }))

  it.effect("captures training expressions and allows explicit binding to another row shape", () => Effect.gen(function*() {
    const snapshot = yield* Frame.materialize(Frame.fromRows([
      { id: "a", x: 0, y: 10, trainingNote: "old" }, { id: "b", x: 2, y: 30, trainingNote: "old" },
    ]))
    let key: "x" | "y" = "x"
    let select: PcaOptions<Point, "signal", "PC1">["columns"] = $ => ({ signal: $[key] })
    const fit = yield* pca(snapshot, {
      ...scaling, axes: ["PC1"], rowOrder: ["id"], columns: $ => select($),
    })
    key = "y"
    const scores = project(fit, snapshot, { axes: ["PC1"] })
    select = () => { throw new Error("training selector must not run during projection") }
    expect((yield* Frame.collect(scores)).map(row => row.PC1)).toEqual([expect.closeTo(-Math.SQRT1_2), expect.closeTo(Math.SQRT1_2)])
    const piped = snapshot.pipe(project(fit, { axes: ["PC1"] }))
    expect(yield* Frame.collect(piped)).toEqual(yield* Frame.collect(scores))

    const target = Frame.fromRows([{ station: 17, measurement: 2, label: "new" }])
    const rows = yield* Frame.collect(project(fit, target, { axes: ["PC1"], columns: $ => ({ signal: $.measurement }) }))
    expectTypeOf<(typeof rows)[number]["station"]>().toEqualTypeOf<number>()
    expectTypeOf<"id" extends keyof (typeof rows)[number] ? true : false>().toEqualTypeOf<false>()
    expect(rows).toEqual([{ station: 17, measurement: 2, label: "new", PC1: expect.closeTo(Math.SQRT1_2) }])
  }))

  it.effect("scores features on exposed Float64 values without rounding stored snapshot cells", () => Effect.gen(function*() {
    const base = 2 ** 53
    const snapshot = yield* Frame.materialize(Frame.fromRows([0, 2, 6].map((offset, id) => ({ id, x: base + offset }))).pipe(
      Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
      Columns.derive($ => ({ x: $.x.add(1) })),
    ))
    const fit = yield* pca(snapshot, { ...scaling, rowOrder: ["id"], axes: ["PC1"], columns: $ => ({ signal: $.x.sub(base) }) })
    const projected = project(fit, snapshot, { axes: ["PC1"] })
    const result = yield* Frame.collect(projected.pipe(Columns.select($ => ({ offset: $.x.sub(base), score: $.PC1 }))))
    expect(result).toEqual([{ offset: 1, score: -1 }, { offset: 3, score: 0 }, { offset: 7, score: 1 }])
  }))

  it.effect("rejects nonfinite features with erased types and overflow while scoring finite features", () => Effect.gen(function*() {
    const input = yield* Frame.materialize(Frame.fromRows([{ id: "a", x: 0 }, { id: "b", x: Number.MIN_VALUE }]))
    const fit = yield* pca(input, { ...scaling, rowOrder: ["id"], axes: ["PC1"], columns: $ => ({ signal: $.x }) })
    const invalid = Frame.fromRows([{ id: "c", x: "0" as unknown as number }])
    const finite = Frame.fromRows([{ id: "c", x: Number.MAX_VALUE }])
    expect(yield* Effect.flip(Frame.collect(project(fit, invalid, { axes: ["PC1"] })))).toMatchObject({
      _tag: "DataViolation", rule: "finite-projection-binding", message: expect.stringContaining('"signal"'),
    })
    expect(yield* Effect.flip(Frame.collect(project(fit, finite, { axes: ["PC1"] })))).toMatchObject({
      _tag: "DataViolation", rule: "finite-projection-result", message: expect.stringContaining('"PC1"'),
    })
  }))
})
