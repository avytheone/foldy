import { Columns, Filter, Frame, Rows } from "@foldy/frame"
import { Context, Schema } from "effect"
import { expectTypeOf } from "vitest"

class Archive extends Context.Service<Archive, string>()("test/rows-filter/Archive") { }

class Late extends Filter("transit/Late", {
  requires: { delayMin: Schema.NumberFromString },
  where: $ => $.delayMin.gt(5),
}) { }

type Arrival = { readonly trip: "R17"; readonly delayMin: number; readonly station: string }
type Report<A extends object> = Frame<A, "archive-error", Archive>

export function namedFilterContract(
  input: Report<Arrival>,
  missing: Report<Omit<Arrival, "delayMin">>,
  encoded: Report<{ readonly delayMin: string }>,
  nullable: Report<{ readonly delayMin: number | null }>,
) {
  const onlyLate = Rows.where(Late)
  expectTypeOf(Rows.where(input, Late)).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(Rows.where(input, $ => $.delayMin.gt(5))).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(input.pipe(onlyLate)).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(input.pipe(Rows.where($ => $.delayMin.gt(5)))).toEqualTypeOf<Report<Arrival>>()

  // @ts-expect-error The rule requires a delayMin column.
  missing.pipe(onlyLate)
  // @ts-expect-error Direct calls also validate required fields.
  Rows.where(missing, Late)
  // @ts-expect-error Validation needs a decoded value.
  Rows.where(encoded, Late)
  // @ts-expect-error The rule reads a number in its decoded form.
  encoded.pipe(onlyLate)
  // @ts-expect-error The rule does not accept null.
  nullable.pipe(onlyLate)

  Filter("transit/Invalid", {
    requires: { delayMin: Schema.Number },
    // @ts-expect-error The rule cannot access an undeclared column.
    where: $ => $.trip.eq("R17"),
  })
}

export function customTransformContract(input: Report<Arrival>) {
  const orderLate: Frame.Transform<Arrival> = frame => frame.pipe(Rows.where(Late), Rows.orderBy($ => [$.delayMin.desc()]))
  const addMinutes: Frame.Transform<Arrival, Arrival & { readonly minutes: number }> = frame =>
    frame.pipe(Columns.derive($ => ({ minutes: $.delayMin })))
  const projectMinutes: Frame.Transform<Arrival & { readonly minutes: number }, { readonly minutes: number }> = frame =>
    frame.pipe(Columns.select($ => ({ minutes: $.minutes })))

  expectTypeOf(input.pipe(orderLate)).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(input.pipe(orderLate, addMinutes, projectMinutes)).toEqualTypeOf<Report<{ readonly minutes: number }>>()
}
