import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { examples } from "../src/demos/home-examples.ts"
import { latency } from "../src/demos/latency.ts"

test("the homepage uses the results of the displayed queries and restored model", async () => {
  const { times, slow, forecast } = await Effect.runPromise(examples.pipe(Effect.provide(Frame.local)))
  assert.deepEqual(times.map(row => row.seconds), [0.24, 0.175, 0.32])
  assert.deepEqual(slow.map(row => row.mean), [280])
  assert.deepEqual(forecast.map(row => [row.slot, row.expectedSales.toFixed(2)]), [["early", "6.04"], ["late", "8.29"]])
})

test("response time probe follows the density and reports the upper tail", () => {
  const { thresholds, profiles, mean, stdDev } = latency
  assert.equal(thresholds.length, 41)
  for (const [i, t] of thresholds.entries()) {
    assert.equal(t.ms, 100 + i * 5)
    if (i) assert.ok(t.probability < thresholds[i - 1]!.probability)
    if (i % 2 === 0) assert.equal(+t.height.toFixed(2), profiles[0]![(t.ms - 100) / 2])
    assert.ok(Math.abs(t.probability + thresholds.at(-1 - i)!.probability - 1) < 1e-12)
  }
  const at = (ms: number) => thresholds.find(t => t.ms === ms)!.probability
  assert.equal(at(mean), 0.5)
  assert.equal((at(225) * 100).toFixed(2), "20.23")
  assert.ok(Math.abs(at(mean + stdDev) - 0.15865525393145707) < 1e-12)
})
