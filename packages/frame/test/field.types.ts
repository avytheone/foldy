import { Frame } from "@foldy/frame"
import { Context, type Optic, Schema } from "effect"
import { expectTypeOf } from "vitest"

const Offer = Schema.Struct({ title: Schema.String, price: Schema.NumberFromString, stock: Schema.NullOr(Schema.Number) })
type Offer = typeof Offer.Type
const title = Frame.field(Offer, "title")
const price = Frame.field(Offer, "price")
const stock = Frame.field(Offer, "stock")
const sale = price.when(p => p.gte(20))
const tags = Frame.select(title, price)
const eligible = Frame.where(sale)
const discount = Frame.derive(sale.over(p => p.sub(2)))
const prices = Frame.series(price)

class Archive extends Context.Service<Archive, string>()("test/field/Archive") {}
type Report<A extends object> = Frame<A, "offline", Archive>
type Listing = { readonly title: "Relay"; readonly price: number; readonly sku: string }

export function selection(input: Report<Listing>, row: Offer, fields: Frame.Fields<Listing>) {
  expectTypeOf(price).toEqualTypeOf<Frame.Field<Offer, "price">>()
  expectTypeOf(price.name).toEqualTypeOf<"price">()
  expectTypeOf(price.lens).toEqualTypeOf<Optic.Lens<Offer, number>>()
  expectTypeOf(price.read(row)).toEqualTypeOf<number>()
  expectTypeOf(price.read(fields)).toEqualTypeOf<Frame.Expr<number>>()
  expectTypeOf(stock.read(row)).toEqualTypeOf<number | null>()
  expectTypeOf(sale).toEqualTypeOf<Frame.FieldSelection<"price", number>>()
  expectTypeOf(price.over(p => p.add(2))).toEqualTypeOf<Frame.FieldUpdate<"price", number>>()
  expectTypeOf(Frame.vary(row, price.lens, [18, 20])).toEqualTypeOf<Frame<Offer>>()
  expectTypeOf(input.pipe(eligible)).toEqualTypeOf<Report<Listing>>()
  expectTypeOf(Frame.where(input, sale)).toEqualTypeOf<Report<Listing>>()
  expectTypeOf(input.pipe(discount)).toMatchTypeOf<Report<Listing>>()
  expectTypeOf(Frame.derive(input, price.over(p => p.sub(2)))).toMatchTypeOf<Report<Listing>>()
  expectTypeOf(input.pipe(prices)).toEqualTypeOf<Frame.Series<number, "offline", Archive>>()
  expectTypeOf(Frame.series(input, title)).toEqualTypeOf<Frame.Series<"Relay", "offline", Archive>>()
  expectTypeOf(input.pipe(eligible, discount, tags)).toEqualTypeOf<Report<Pick<Listing, "price" | "title">>>()
  expectTypeOf(Frame.select(input, title, price)).toEqualTypeOf<Report<Pick<Listing, "price" | "title">>>()
  expectTypeOf(input.pipe(Frame.select(price))).toEqualTypeOf<Report<{ readonly price: number }>>()
  const narrow = Frame.fromRows([{ price: 20 as const }]).pipe(discount)
  expectTypeOf<Frame.Row<typeof narrow>["price"]>().toEqualTypeOf<number>()
  const available = Frame.fromRows([row]).pipe(Frame.requireValues(stock.name), Frame.series(stock))
  expectTypeOf(available).toEqualTypeOf<Frame.Series<number>>()
  const fill = Frame.derive(stock.over(n => n.fillNull(0)))
  const filled = Frame.fromRows([row]).pipe(fill)
  expectTypeOf<Frame.Row<typeof filled>["stock"]>().toEqualTypeOf<number>()
  const conditional = Frame.derive(Frame.fromRows([row]), stock.when(n => n.lt(0)).over(() => Frame.literal(0)))
  expectTypeOf<Frame.Row<typeof conditional>["stock"]>().toEqualTypeOf<number | null>()
}

export function nested(fields: Frame.Fields<{ offer: Listing | null; alternative?: Listing }>) {
  expectTypeOf(price.read(fields.offer)).toEqualTypeOf<Frame.Expr<number | null>>()
  expectTypeOf(price.read(fields.alternative)).toEqualTypeOf<Frame.Expr<number | undefined>>()
}

export function reject(
  row: Offer, key: "stock" | "price", missing: Report<{ title: string }>,
  encoded: Report<typeof Offer.Encoded>, nullable: Report<{ price: number | null }>,
) {
  // @ts-expect-error Unknown struct field.
  Frame.field(Offer, "cost")
  // @ts-expect-error A dynamic key cannot promise to update both columns.
  Frame.field(Offer, key)
  // @ts-expect-error Absence needs an explicit policy.
  Frame.field(Schema.Struct({ price: Schema.optionalKey(Schema.Number) }), "price")
  // @ts-expect-error Only scalar fields have query updates.
  Frame.field(Schema.Struct({ offer: Offer }), "offer")
  // @ts-expect-error Read the decoded value.
  price.read({ price: "20" })
  // @ts-expect-error A nullable parent in a query does not make the decoded field nullable.
  price.read({ price: null })
  // @ts-expect-error A predicate must be a boolean expression.
  price.when(p => p.add(2))
  // @ts-expect-error An update must build a row expression.
  sale.over(() => 21)
  // @ts-expect-error An update cannot change the type of the focus.
  price.over(p => p.asString())
  // @ts-expect-error Group expressions cannot replace individual cells.
  price.over(() => Frame.count())
  // @ts-expect-error Only the lens determines the replacement type.
  Frame.vary(row, price.lens, ["20"])
  // @ts-expect-error A partial optic cannot guarantee one replacement per scenario.
  Frame.vary(row, price.lens.check(Schema.isGreaterThan(0)), [20])
  // @ts-expect-error Missing field in a prebuilt projection.
  missing.pipe(tags)
  // @ts-expect-error A series needs the field.
  Frame.series(missing, price)
  // @ts-expect-error A prepared predicate needs non-null prices.
  nullable.pipe(eligible)
  // @ts-expect-error A prepared update needs numeric prices.
  encoded.pipe(discount)
  // @ts-expect-error Direct calls also check decoded inputs.
  Frame.select(encoded, price)
  // @ts-expect-error A dynamic projection cannot promise both columns.
  Frame.select(key === "stock" ? stock : price)
  const alternatives = key === "stock" ? [price, stock] as const : [price] as const
  // @ts-expect-error The list may not include stock.
  Frame.select(...alternatives)
  // @ts-expect-error Selection drops the stock column.
  Frame.fromRows([row]).pipe(tags, Frame.select(stock))
}
