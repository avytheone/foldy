import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { rowExpressionScope } from "@foldy/frame/adapter"
import { Effect, Optic, Schema, Stream } from "effect"

const Offer = Schema.Struct({ title: Schema.String, price: Schema.NullOr(Schema.Finite), copies: Schema.Int })
type Offer = typeof Offer.Type
const title = Frame.field(Offer, "title")
const price = Frame.field(Offer, "price")
const sale = price.when(p => p.gte(20))
const markdown = sale.over(p => p.sub(2))
const rows: readonly Offer[] = [
  { title: "Orbit", price: 18, copies: 4 },
  { title: "Relay", price: 20, copies: 1 },
  { title: "Signals", price: null, copies: 7 },
  { title: "Mono", price: 22, copies: 3 },
]

layer(Frame.local)("Frame.field", it => {
  it("uses a total Effect lens over the decoded record", () => {
    const { get, replace } = price.lens
    for (const row of rows) {
      expect(price.read(row)).toBe(get(row))
      expect(replace(get(row), row)).toEqual(row)
      expect(get(replace(17, row))).toBe(17)
      expect(replace(null, replace(19, row))).toEqual(replace(null, row))
    }
    expect(Schema.is(Offer)(replace(NaN, rows[0]!))).toBe(false)
  })

  it.effect("filters or updates the same selection without losing unselected rows on update", () => Effect.gen(function*() {
    const source = Frame.fromRows(rows, { schema: Offer })
    const eligible = Frame.where(source, sale)
    const revised = source.pipe(Frame.derive(markdown))
    const traversal = Optic.id<readonly Offer[]>().forEach(offer =>
      offer.compose(price.lens).refine((p): p is number => p !== null && p >= 20))
    const expected = traversal.modifyAll(p => p - 2)(rows)
    expect(yield* Frame.collect(eligible)).toEqual([rows[1], rows[3]])
    expect(yield* Frame.collect(revised)).toEqual(expected)
    expect(expected.map(price.read)).toEqual([18, 18, null, 20])
    expect(yield* Frame.collect(source)).toEqual(rows)
    const diff = Frame.diff(source, revised, { key: [title.name], compare: [price.name] })
    expect((yield* Frame.collect(diff)).map(change => change.key.title)).toEqual(["Relay", "Mono"])
    expect(Frame.explain(revised)).toEqual(Frame.explain(source.pipe(
      Frame.derive($ => ({ price: Frame.ifElse($.price.gte(20), $.price.sub(2), $.price) })),
    )))
  }))

  it.effect("rebinds fields on each step and checks a plan without running its source", () => Effect.gen(function*() {
    let reads = 0
    const source = Frame.fromEffect(Effect.sync(() => { reads++; return rows }))
    const project = Frame.select(title, price)
    const tags = source.pipe(Frame.derive(markdown), Frame.where(sale), project)
    yield* Frame.check(tags)
    expect(Frame.explain(tags).nodes.map(n => n.kind)).toEqual(["fromEffect", "derive", "filter", "select"])
    expect(reads).toBe(0)
    expect(yield* Frame.collect(tags)).toEqual([{ title: "Mono", price: 20 }])
    expect(reads).toBe(1)
    const stream = Frame.fromStream(Stream.fromIterable(rows))
    const fromStream = stream.pipe(Frame.where(sale), Frame.derive(markdown), project, Frame.stream)
    expect(yield* Stream.runCollect(fromStream)).toEqual([{ title: "Relay", price: 18 }, { title: "Mono", price: 20 }])
    const foreign = price.read(rowExpressionScope<Offer>().fields)
    const bad = source.pipe(Frame.derive(price.over(() => foreign)))
    expect(yield* Effect.flip(Frame.check(bad))).toBeInstanceOf(Frame.InvalidPlan)
    expect(reads).toBe(1)
  }))

  it.effect("preserves scoped expressions, aggregate semantics and exact arithmetic", () => Effect.gen(function*() {
    const source = Frame.fromRows(rows)
    const tagged = Frame.select(source, price, title)
    expect(yield* Frame.collect(tagged)).toEqual(rows.map(({ price, title }) => ({ price, title })))
    expect(yield* Frame.collect(Frame.select(source, price, title, price))).toEqual(yield* Frame.collect(tagged))
    const total = tagged.pipe(Frame.summarize($ => ({ sum: Frame.sum(price.read($)), selected: Frame.countWhere(sale($)) })))
    expect(yield* Frame.collect(total)).toEqual([{ sum: 60, selected: 2 }])
    const options = { method: "linear", empty: "null" } as const
    expect(yield* Frame.quantile(Frame.series(source, price), 0.5, options)).toBe(20)
    expect(yield* source.pipe(Frame.series(price), Frame.quantile(0.5, options))).toBe(20)
    const exact = source.pipe(
      Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
      Frame.derive(price.over(x => x.div(7))),
      Frame.derive(price.over(x => x.mul(7))),
    )
    expect(yield* Frame.collect(exact)).toEqual(rows)
  }))

  it.effect("skips a partial calculation outside the selection and retains earlier errors", () => Effect.gen(function*() {
    const source = Frame.fromRows([{ price: -1 }, { price: 0 }, { price: 4 }, { price: null }])
    const valid = price.when(p => p.gt(0))
    const roots = Frame.derive(source, valid.over(p => p.sqrt()))
    expect((yield* Frame.collect(roots)).map(price.read)).toEqual([-1, 0, 2, null])
    const invalid = source.pipe(
      Frame.derive(valid.over(p => p.div(0))),
      Frame.derive(price.over(() => Frame.literal(1))),
    )
    expect(yield* Effect.flip(Frame.collect(invalid))).toMatchObject({ _tag: "DataViolation", rule: "division-by-zero" })
  }))

  it.effect("keeps literal property names, including names used by objects and expressions", () => Effect.gen(function*() {
    const Fields = Schema.Struct({ ["__proto__"]: Schema.Number, add: Schema.String })
    const proto = Frame.field(Fields, "__proto__")
    const add = Frame.field(Fields, "add")
    const input = { ["__proto__"]: 2, add: "copy" }
    const table = Frame.fromRows([input]).pipe(Frame.derive(proto.over(p => p.add(1))), Frame.select(proto, add))
    const [row] = yield* Frame.collect(table)
    expect(row).toStrictEqual(proto.lens.replace(3, input))
    expect(Object.getPrototypeOf(row!)).toBe(Object.prototype)
    expect(Object.hasOwn(row!, "__proto__")).toBe(true)
    expect(proto.read(row!)).toBe(3)
  }))

  it.effect("propagates missing parents when the leaf is required", () => Effect.gen(function*() {
    const listings: Array<{ offer?: Offer | null }> = [{ offer: rows[0]! }, { offer: null }, {}]
    const names = Frame.fromRows(listings).pipe(Frame.select($ => ({ name: title.read($.offer) })))
    expect(yield* Frame.collect(names)).toStrictEqual([{ name: "Orbit" }, { name: null }, { name: undefined }])
  }))

  it.effect("builds ordered independent scenarios with composed and custom lenses", () => Effect.gen(function*() {
    const original = Object.freeze({ shop: "Side B", offer: Object.freeze(rows[1]!) })
    const lens = Optic.id<typeof original>().key("offer").compose(price.lens)
    const cases = Frame.vary(original, lens, [18, null, 18])
    expect(yield* Frame.collect(cases)).toEqual([18, null, 18].map(price => ({
      ...original, offer: { ...original.offer, price },
    })))
    expect(yield* Frame.collect(Frame.vary(original, lens, []))).toEqual([])
    expect(original.offer.price).toBe(20)
    const seen: number[] = []
    const custom = Optic.makeLens<{ cents: number }, number>(
      row => row.cents / 100,
      (units, row) => { seen.push(row.cents); return { cents: units * 100 } },
    )
    const alternatives = Frame.vary({ cents: 100 }, custom, [0, 5, 2])
    expect(seen).toEqual([100, 100, 100])
    expect(yield* Frame.collect(alternatives)).toEqual([{ cents: 0 }, { cents: 500 }, { cents: 200 }])
  }))
})
