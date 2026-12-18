import { Context, Data, Effect, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"

class TillOffline extends Data.TaggedError("TillOffline") {}
class Till extends Context.Service<Till, {
  readonly read: Effect.Effect<unknown, TillOffline>
}>()("side-b/Till") {}

const Sale = Schema.Struct({ title: Schema.String, units: Schema.fromJsonString(Schema.Finite) })
const sales = Frame.fromEffect(Till.use(till => till.read), { schema: Sale })
const paid = sales.pipe(Frame.where($ => $.units.gt(0)))

const fixtures = Layer.succeed(Till, {
  read: Effect.succeed([{ title: "Orbit", units: "2" }]),
})
const offline = Layer.succeed(Till, { read: Effect.fail(new TillOffline()) })

export const tryTills = Effect.gen(function*() {
  // The check runs before we supply any implementation of Till.
  yield* Frame.check(paid)

  const report = Frame.collect(paid)
  const open = yield* report.pipe(Effect.provide(fixtures))
  const closed = yield* report.pipe(
    Effect.provide(offline),
    Effect.catchTag("TillOffline", error => Effect.succeed({
      reason: error._tag,
      message: "Try again after the till reconnects.",
    })),
  )
  return { open, closed }
})

if (import.meta.main) {
  console.log(await Effect.runPromise(tryTills.pipe(Effect.provide(Frame.local))))
}
