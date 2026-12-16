import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { Atom, AtomRegistry } from "effect/reactivity"
import { Frame } from "@foldy/frame"
import { inventory } from "../../frame/examples/live-stock.ts"
import { sales } from "../../stats/examples/sales.ts"
import { scenario } from "../../stats/examples/what-if.ts"

test("a mounted Atom retrains only when starting a new model runtime", async () => {
  const rows = await Effect.runPromise(Frame.collect(sales).pipe(Effect.provide(Frame.local)))
  let reads = 0
  const { shift, forecast } = scenario(Frame.fromEffect(Effect.sync(() => {
    reads++
    return rows
  })))
  assert.equal(reads, 0)
  const compare = Effect.gen(function*() {
    yield* Atom.mount(forecast)
    const read = Atom.getResult(forecast, { suspendOnWaiting: true })
    const early = yield* read
    yield* Atom.set(shift, { visitors: 35, price: 20 })
    const late = yield* read
    yield* Atom.set(shift, { visitors: 35, price: 22 })
    const revised = yield* read
    assert.deepEqual([...early, ...late, ...revised].map(r => r.expectedSales.toFixed(2)), ["6.04", "8.29", "6.79"])
  }).pipe(Effect.scoped, Effect.provide(AtomRegistry.layer))
  await Effect.runPromise(compare)
  assert.equal(reads, 1)
  await Effect.runPromise(compare)
  assert.equal(reads, 2)
})

test("a changed threshold and a committed delivery both refresh the same shelf", async () => {
  await Effect.runPromise(Effect.gen(function*() {
    const { below, low, restock } = yield* inventory
    yield* Atom.mount(low)
    const read = Atom.getResult(low, { suspendOnWaiting: true })
    assert.deepEqual((yield* read).map(r => r.title), ["Orbit", "Relay"])
    yield* Atom.set(below, 2)
    assert.deepEqual((yield* read).map(r => r.title), ["Relay"])
    yield* Atom.set(restock, "Relay")
    yield* Atom.getResult(restock, { suspendOnWaiting: true })
    assert.deepEqual(yield* read, [])
    yield* Atom.set(below, 7)
    assert.deepEqual((yield* read).map(r => r.copies), [2, 6])
  }).pipe(Effect.scoped, Effect.provide(AtomRegistry.layer)))
})
