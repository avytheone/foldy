import { Frame } from "@foldy/frame"
import { Context, Schema } from "effect"
import { expectTypeOf } from "vitest"

class Archive extends Context.Service<Archive, string>()("test/rows-filter/Archive") { }

class Late extends Frame.Filter("transit/Late", {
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
  const onlyLate = Frame.where(Late)
  expectTypeOf(Frame.where(input, Late)).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(Frame.where(input, $ => $.delayMin.gt(5))).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(input.pipe(onlyLate)).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(input.pipe(Frame.where($ => $.delayMin.gt(5)))).toEqualTypeOf<Report<Arrival>>()

  // @ts-expect-error The rule requires a delayMin column.
  missing.pipe(onlyLate)
  // @ts-expect-error Direct calls also validate required fields.
  Frame.where(missing, Late)
  // @ts-expect-error Validation needs a decoded value.
  Frame.where(encoded, Late)
  // @ts-expect-error The rule reads a number in its decoded form.
  encoded.pipe(onlyLate)
  // @ts-expect-error The rule does not accept null.
  nullable.pipe(onlyLate)

  Frame.Filter("transit/Invalid", {
    requires: { delayMin: Schema.Number },
    // @ts-expect-error The rule cannot access an undeclared column.
    where: $ => $.trip.eq("R17"),
  })
}

export function customTransformContract(input: Report<Arrival>) {
  const orderLate: Frame.Transform<Arrival> = frame => frame.pipe(Frame.where(Late), Frame.orderBy($ => [$.delayMin.desc()]))
  const addMinutes: Frame.Transform<Arrival, Arrival & { readonly minutes: number }> = frame =>
    frame.pipe(Frame.derive($ => ({ minutes: $.delayMin })))
  const projectMinutes: Frame.Transform<Arrival & { readonly minutes: number }, { readonly minutes: number }> = frame =>
    frame.pipe(Frame.select($ => ({ minutes: $.minutes })))

  expectTypeOf(input.pipe(orderLate)).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(input.pipe(orderLate, addMinutes, projectMinutes)).toEqualTypeOf<Report<{ readonly minutes: number }>>()
}
