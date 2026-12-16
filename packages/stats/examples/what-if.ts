import { Effect, Layer } from "effect"
import { Atom, AtomRegistry } from "effect/reactivity"
import { Frame } from "@foldy/frame"
import { Sales, sales } from "./sales.ts"

// Fit when the runtime starts. Only the schedule changes while the view is mounted.
export function scenario(history = sales) {
  const active = Layer.effect(Sales.Current, Sales.fit(history)).pipe(Layer.provideMerge(Frame.local))
  const app = Atom.runtime(active)

  const shift = Atom.make({ visitors: 25, price: 20 })
  const forecast = app.atom(get => {
    const next = Frame.fromRows([get(shift)])
    return Sales.predict(next).pipe(
      Effect.flatMap(Frame.collect),
    )
  })

  return { shift, forecast }
}

if (import.meta.main) {
  const { shift, forecast } = scenario()
  const read = Atom.getResult(forecast, { suspendOnWaiting: true })
  const compare = Effect.gen(function*() {
    yield* Atom.mount(forecast)
    const early = yield* read
    yield* Atom.set(shift, { visitors: 35, price: 20 })
    const late = yield* read
    yield* Atom.set(shift, { visitors: 35, price: 22 })
    return [...early, ...late, ...(yield* read)]
  })
  console.table(await Effect.runPromise(compare.pipe(Effect.scoped, Effect.provide(AtomRegistry.layer))))
}
