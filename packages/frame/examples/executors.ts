import { Effect, Layer, Ref } from "effect"
import { Frame } from "@foldy/frame"
import { lowStock } from "./shelf.ts"

// Build a decorator from the existing executor. Count rows returned by collect and preview.
const counted = (counter: Ref.Ref<number>) => Layer.effect(Frame.Executor, Frame.Executor.useSync(base => Frame.Executor.of({
  ...base,
  execute: (plan, output) => base.execute(plan, output).pipe(
    Effect.tap(rows => Ref.update(counter, n => n + rows.length)),
  ),
})))

const run = Effect.gen(function*() {
  const counter = yield* Ref.make(0)
  const instrumented = counted(counter).pipe(Layer.provide(Frame.local))
  const report = Frame.collect(lowStock(3))
  const plain = yield* report.pipe(Effect.provide(Frame.local))
  const measured = yield* report.pipe(Effect.provide(instrumented))
  return { plain, measured, countedRows: yield* Ref.get(counter) }
})

console.log(JSON.stringify(await Effect.runPromise(run), null, 2))
