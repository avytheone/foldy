import assert from "node:assert/strict"
import test from "node:test"
import { windows } from "../src/demos/window.ts"
import { influence } from "../src/demos/influence.ts"

test("the day before Wednesday and the last measured day differ", () => {
  const [all, measured] = windows
  assert.deepEqual(all.map(r => [r.day, r.from, r.drop]), [[1, null, null], [2, 1, null], [3, 2, null]])
  assert.deepEqual(measured.map(r => [r.day, r.from, r.drop]), [[1, null, null], [3, 1, 4]])
})

test("all thirteen held-out errors agree with the PRESS residual from the full model", () => {
  assert.equal(influence.cases.length, 13)
  for (const { week, diagnostic, sales, predicted } of influence.cases) {
    assert.equal(diagnostic.key, week)
    assert.ok(Math.abs(sales - predicted - diagnostic.pressResidual!) < 1e-10)
  }
  const last = influence.cases.at(-1)!
  assert.equal(last.predicted.toFixed(2), "17.34")
  assert.equal(last.diagnostic.fitted.toFixed(2), "10.15")
  assert.equal(last.diagnostic.cooksDistance!.toFixed(2), "4.99")
})
