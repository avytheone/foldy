import assert from "node:assert/strict"
import test from "node:test"
import { machines, means, plots, queues, readings, services } from "../src/demos/concept-data.ts"
import { lesson } from "../src/docs/lessons.ts"

test("the two services have the same mean but only one misses the deadline", () => {
  assert.deepEqual(services.map(ms => ms.reduce((a, b) => a + b) / ms.length), [100, 100])
  assert.deepEqual(services.map(ms => ms.filter(value => value > 300).length), [0, 1])
  assert.deepEqual(plots.services.map(h => h.values), [[4, 4, 0, 0, 0], [7, 0, 0, 0, 1]])
  for (const h of plots.services) assert.deepEqual(h.edges, [0, 100, 200, 300, 400, 500])
})

test("the bootstrap plot counts every ordered draw, including repetitions", () => {
  assert.equal(means.length, 4 ** 4)
  assert.deepEqual(machines.map(m => m.values.reduce((a, b) => a + b) / 4), [80, 55])
  const sorted = means.toSorted((a, b) => a - b)
  assert.equal(sorted[6], 45)
  assert.equal(sorted.at(-7), 140)
  assert.deepEqual(plots.bootstrap.values, [80, 41, 68, 54, 4, 8, 1])
  assert.equal(plots.bootstrap.values.reduce((a, b) => a + b), means.length)
})

test("the highlighted windows reproduce Foldy's forecasts and captions", () => {
  for (const [i, { window, prediction }] of plots.windows.entries()) {
    const expected = readings.slice(-window).reduce((a, b) => a + b) / window
    assert.equal(prediction, expected)
    const { answer } = lesson("moving-average").options[i]!
    assert.equal(answer.en, prediction + " ms")
    assert.equal(answer.ru, prediction + " мс")
  }
})

test("the illustrative AR rule closes half the gap from either direction", () => {
  assert.deepEqual(queues, [[36, 28, 24, 22], [20, 20, 20, 20], [4, 12, 16, 18]])
})
