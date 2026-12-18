import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

// Keep the same input as the walkthrough. The lesson shows the bodies of
// these functions, and extracts their row types from the compiler at build.
const Input = Schema.Struct({
  route: Schema.String,
  delay: Schema.NullOr(Schema.Number),
})
const calls = Frame.fromRows([{ route: "T7", delay: 7 }], { schema: Input })

function narrowFirst() {
  const known = calls.pipe(Frame.requireValues("delay"))
  const flagged = known.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
  const result = flagged.pipe(Frame.select($ => ({ id: $.route, late: $.late })))
  return result
}

function compareFirst() {
  const flagged = calls.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
  const known = flagged.pipe(Frame.requireValues("delay"))
  const result = known.pipe(Frame.select($ => ({ id: $.route, late: $.late })))
  return result
}

// This one only goes to the compiler. Never evaluate an invalid expression.
export function projectFirst() {
  const ids = calls.pipe(Frame.select($ => ({ id: $.route })))
  // @ts-expect-error The projection removed delay.
  const result = ids.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
  return result
}

export const observations = await Effect.runPromise(Effect.all([
  Frame.collect(narrowFirst()),
  Frame.collect(compareFirst()),
]).pipe(Effect.provide(Frame.local)))
