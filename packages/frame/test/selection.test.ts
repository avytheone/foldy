import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { rowExpressionScope } from "@foldy/frame/adapter"
import { Selection } from "@foldy/frame/selection"
import { Effect, Schema, Stream } from "effect"

const Base = Schema.Struct({ title: Schema.String, price: Schema.NumberFromString, stock: Schema.NullOr(Schema.Int) })
const Offer = Base.pipe(Selection.withOptics)
const title = Offer.optic("title")
const price = Offer.optic($ => $.price)
const stock = Offer.optic($ => $.stock)
const surplus = Selection.where(Offer, $ => $.stock.gt(100).and($.price.gte(20)))
const tags = surplus.select(title, price)
const prices = surplus.select(price)
const discount = Frame.update(prices, p => p.sub(2))
const rows = [
  { title: "Orbit", price: 18, stock: 180, id: 1 },
  { title: "Relay", price: 20, stock: 120, id: 2 },
  { title: "Mono", price: 22, stock: 100, id: 3 },
  { title: "Dunes", price: 24, stock: null, id: 4 },
]

layer(Frame.local)("Selection", it => {
  it("adds optics to a fresh struct while preserving codecs, checks and field schemas", () => {
    const checked = Base.check(Schema.makeFilter(row => row.price > 0 || "Expected a positive price"))
    const catalog = checked.pipe(Selection.withOptics).annotate({ title: "Catalog" })
    expect(checked).not.toHaveProperty("optic")
    expect(Base).not.toHaveProperty("optic")
    expect(Schema.isSchema(catalog)).toBe(true)
    expect(catalog.fields).toBe(Base.fields)
    const encoded = { title: "Mono", price: "20", stock: 3 }
    const decoded = Schema.decodeSync(catalog)(encoded)
    expect(catalog.optic("price").read(decoded)).toBe(20)
    expect(catalog.optic($ => $.price).lens.get(decoded)).toBe(20)
    expect(Schema.encodeSync(catalog)(decoded)).toEqual(encoded)
    expect(() => Schema.decodeSync(catalog)({ ...encoded, price: "0" })).toThrow()
    expect(() => catalog.make({ ...decoded, price: 0 })).toThrow()
    const titles = catalog.mapFields(({ title }) => ({ title })).pipe(Selection.withOptics)
    expect(titles.optic($ => $.title).read(decoded)).toBe("Mono")
  })

  it("uses literal keys, including inherited names, and rejects unknown JavaScript lookups", () => {
    const S = Schema.Struct({ ["__proto__"]: Schema.Int, toString: Schema.String }).pipe(Selection.withOptics)
    expect(S.optic($ => $.__proto__).name).toBe("__proto__")
    expect(S.optic($ => $.toString).name).toBe("toString")
    expect(() => Reflect.apply(Offer.optic, null, ["constructor"])).toThrow(TypeError)
    expect(() => Reflect.apply(Offer.optic, null, [() => 3])).toThrow(TypeError)
  })

  it.effect("selects rows before columns and updates only one cell per matching row", () => Effect.gen(function*() {
    const source = Frame.fromRows(rows)
    expect(yield* Frame.collect(Frame.where(source, surplus))).toEqual([rows[1]])
    expect(yield* source.pipe(Frame.select(tags), Frame.collect)).toEqual([{ title: "Relay", price: 20 }])
    expect(yield* Frame.collect(Frame.select(source, prices))).toEqual([{ price: 20 }])
    const revised = source.pipe(discount)
    expect(yield* Frame.collect(revised)).toEqual([rows[0], { ...rows[1], price: 18 }, rows[2], rows[3]])
    expect(yield* revised.pipe(Frame.select(tags), Frame.collect)).toEqual([])
    expect(yield* Frame.collect(source)).toEqual(rows)
    const explicit = source.pipe(Frame.derive($ => ({ price: Frame.ifElse(surplus($), $.price.sub(2), $.price) })))
    expect(Frame.explain(revised)).toEqual(Frame.explain(explicit))
    expect(Frame.explain(Frame.select(source, tags))).toEqual(Frame.explain(source.pipe(
      Frame.where(surplus), Frame.select(title, price),
    )))
  }))

  it.effect("uses a single field condition on a different row shape, with lazy branches on a stream", () => Effect.gen(function*() {
    const input = [{ price: -1, stock: null }, { price: 0, stock: 0 }, { price: 16, stock: 101 }]
    const source = Frame.fromStream(Stream.fromIterable(input))
    const many = Selection.where(stock.when(x => x.gt(100)))
    const updated = Frame.update(source, many.select(price), p => p.sqrt())
    expect(yield* Stream.runCollect(Frame.stream(updated))).toEqual([input[0], input[1], { price: 4, stock: 101 }])
    expect(yield* source.pipe(Frame.where(many), Frame.collect)).toEqual([input[2]])
    const positive = price.when(p => p.gt(0))
    expect(yield* source.pipe(Frame.update(positive, p => p.sqrt()), Frame.collect))
      .toEqual(yield* Frame.collect(updated))
  }))

  it.effect("captures positional choices, preserving order and repeats, and rejects ambiguous updates", () => Effect.gen(function*() {
    const source = Frame.fromRows(rows)
    const requested = [-1, 0, -1]
    const ends = Selection.takeAt(requested).select(title, title)
    requested.pop()
    expect(yield* source.pipe(Frame.select(ends), Frame.collect))
      .toEqual([{ title: "Dunes" }, { title: "Orbit" }, { title: "Dunes" }])
    const middle = Selection.slice(1, -1).select(price)
    expect(yield* Frame.collect(Frame.select(source, middle))).toEqual([{ price: 20 }, { price: 22 }])
    for (const invalid of [ends, middle, tags]) {
      expect(() => Reflect.apply(Frame.update, null, [source, invalid, () => Frame.literal(0)])).toThrow(TypeError)
    }
  }))

  it.effect("binds predicates to the current scope and validates before opening a source", () => Effect.gen(function*() {
    let reads = 0
    const source = Frame.fromEffect(Effect.sync(() => { reads++; return rows }))
    const foreign = price.read(rowExpressionScope<typeof Offer.Type>().fields)
    const bad = Selection.where(Offer, $ => $.price.lt(foreign)).select(price)
    yield* Frame.check(source.pipe(discount, Frame.select(tags)))
    const invalid = [
      Frame.select(source, bad), Frame.update(source, bad, p => p.add(1)),
      Frame.select(source, Selection.takeAt([1.5]).select(price)),
    ]
    for (const plan of invalid) expect(yield* Effect.flip(Frame.check(plan))).toBeInstanceOf(Frame.InvalidPlan)
    expect(reads).toBe(0)
  }))
})
