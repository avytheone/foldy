# Run with a disconnected till

The check needs only an executor. Switch the till layer to see the report or handle TillOffline.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/layers.ts
```

[frame/examples/layers.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/layers.ts)

```ts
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
```

A service describes what your program needs, such as a way to read tickets. A layer supplies an implementation and can manage its lifetime. Choose the real client or a local test double when you run the program.

[Services and layers](/foldy/docs/layers.md)

## API in this code

[`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
