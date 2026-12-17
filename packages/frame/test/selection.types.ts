import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Context, Schema } from "effect"
import { expectTypeOf } from "vitest"

const Base = Schema.Struct({
  title: Schema.String, price: Schema.NumberFromString, stock: Schema.NullOr(Schema.Number),
  note: Schema.optionalKey(Schema.String), labels: Schema.optionalKey(Schema.Array(Schema.String)),
})
const Offer = Base.pipe(Selection.withOptics)
type Offer = typeof Offer.Type
const price = Offer.optic("price")
const title = Offer.optic($ => $.title)
const stock = Offer.optic(({ stock }) => stock)
const surplus = Selection.where(Offer, $ => $.stock.gt(100))
const tags = surplus.select(title, price)
const prices = surplus.select(price)
const discount = Frame.update(prices, x => x.sub(2))
const overstock = Selection.where(stock.when(x => x.gt(100)))
const pick = Frame.select(overstock.select(price))
const page = Frame.select(Selection.slice(-2).select(title, price))
const reset = Frame.update(overstock.select(price), () => Frame.literal(0))

class Archive extends Context.Service<Archive, string>()("test/selection/Archive") {}
type Report<A extends object> = Frame<A, "offline", Archive>
type Listing = { readonly title: "Relay"; readonly price: number; readonly stock: number; readonly id: string }
type Minimal = Pick<Listing, "price" | "stock">
type Tag = Pick<Listing, "title" | "price">

export function selection(input: Report<Listing>, minimal: Report<Minimal>, tag: Report<Tag>) {
  expectTypeOf<typeof Offer.Type>().toEqualTypeOf<typeof Base.Type>()
  expectTypeOf<typeof Offer.Encoded>().toEqualTypeOf<typeof Base.Encoded>()
  expectTypeOf(Offer.fields.price).toEqualTypeOf<typeof Schema.NumberFromString>()
  expectTypeOf(Offer.optic($ => $.price)).toEqualTypeOf<Frame.Field<Offer, "price">>()
  expectTypeOf(price).toEqualTypeOf<Frame.Field<Offer, "price">>()
  expectTypeOf(title.name).toEqualTypeOf<"title">()
  expectTypeOf(stock).toEqualTypeOf<Frame.Field<Offer, "stock">>()
  expectTypeOf(Offer.annotate({ title: "Offers" }).optic("price")).toEqualTypeOf<typeof price>()
  expectTypeOf(input.pipe(Frame.where(surplus))).toEqualTypeOf<Report<Listing>>()
  expectTypeOf(input.pipe(Frame.select(tags))).toEqualTypeOf<Report<Tag>>()
  expectTypeOf(Frame.select(input, tags)).toEqualTypeOf<Report<Tag>>()
  expectTypeOf(input.pipe(discount)).toMatchTypeOf<Report<Listing>>()
  expectTypeOf(Frame.update(input, prices, p => p.sub(1))).toMatchTypeOf<Report<Listing>>()
  expectTypeOf(input.pipe(discount, Frame.select(tags))).toEqualTypeOf<Report<Tag>>()
  expectTypeOf(tag.pipe(page)).toEqualTypeOf<Report<Tag>>()
  expectTypeOf(minimal.pipe(reset, pick)).toEqualTypeOf<Report<Pick<Minimal, "price">>>()
  expectTypeOf(minimal.pipe(Frame.where(overstock))).toEqualTypeOf<Report<Minimal>>()
  expectTypeOf(minimal.pipe(Frame.update(price.when(p => p.gt(0)), p => p.div(2)))).toMatchTypeOf<Report<Minimal>>()
}

export function reject(
  tag: Report<Tag>, minimal: Report<Minimal>, encoded: Report<typeof Offer.Encoded>,
  wrong: Report<{ title: string; stock: string; price: number }>, key: "price" | "stock",
) {
  // @ts-expect-error Optics are local to the decorated struct.
  Base.optic("price")
  // @ts-expect-error String lookup checks the keys.
  Offer.optic("cost")
  // @ts-expect-error Selectors also check the keys.
  Offer.optic($ => $.cost)
  // @ts-expect-error Optional fields require an absence policy.
  Offer.optic($ => $.note)
  // @ts-expect-error A computed expression is not an address.
  Offer.optic($ => $.price.add(1))
  // @ts-expect-error Only one key is known to be selected.
  Offer.optic(key)
  // @ts-expect-error A dynamic callback cannot guarantee which column is updated.
  Offer.optic($ => $[key])
  // @ts-expect-error Predicates return boolean expressions.
  Selection.where(Offer, $ => $.stock.fillNull(0))
  // @ts-expect-error The fields need to exist on the schema.
  Selection.where(Offer, $ => $.missing.gt(3))
  // @ts-expect-error A selection requires at least one column.
  surplus.select()
  // @ts-expect-error A conditional column list cannot promise both columns.
  surplus.select(key === "stock" ? stock : price)
  // @ts-expect-error Output keys cannot be computed expressions.
  surplus.select(Frame.literal(1))
  // @ts-expect-error The row condition needs the declared stock column.
  tag.pipe(Frame.select(tags))
  // @ts-expect-error A schema-based predicate needs its full declared row type.
  minimal.pipe(discount)
  // @ts-expect-error A field predicate still requires its one source field.
  tag.pipe(pick)
  // @ts-expect-error Predicates must also see compatible columns in a direct call.
  Frame.select(wrong, prices)
  // @ts-expect-error A selected column must have its decoded type.
  encoded.pipe(pick)
  // @ts-expect-error Updates only work on a single target column.
  Frame.update(tags, p => p)
  // @ts-expect-error A slice specifies positions, not an update condition.
  Frame.update(Selection.slice(0, 3).select(price), p => p)
  // @ts-expect-error A change cannot alter the column's declared type.
  Frame.update(prices, p => p.asString())
  // @ts-expect-error The row contract also applies to direct updates.
  Frame.update(wrong, prices, p => p.sub(1))
  // @ts-expect-error The input must contain the column used in the predicate.
  tag.pipe(reset)
}
