import assert from "node:assert/strict"
import test from "node:test"
import { bands, relationships, schedule, stock, tests, weeks } from "../src/demos/stats-data.ts"

test("the booth is compared with the matched shift and the launch is left unpaired", () => {
  assert.deepEqual(weeks.map(w => w.gain), [-1, 3, 4, 0, 2, 5, 1, 1, 4, 3, -2, 4, null])
  for (const test of tests) {
    assert.equal(test.n, weeks.length - 1)
    assert.equal(test.estimate, 2)
    assert.equal(test.pValue < 0.05, test.target < test.lower || test.target > test.upper)
  }
  assert.equal(tests[2]!.pValue, 1)
})

test("every slider position shades the exact right tail and includes the top bin", () => {
  assert.ok(Math.abs(stock.bins.reduce((a, b) => a + b, 0) - 1) < 1e-14)
  for (const plan of stock.plans) {
    const tail = stock.bins.slice(plan.stock + 1).reduce((a, b) => a + b, 0)
    assert.ok(Math.abs(tail - plan.stockout) < 1e-14)
    assert.equal(plan.stockout <= 0.1, plan.stock >= plan.stockFor90Percent)
    assert.equal(plan.stockFor90Percent, 9)
  }
})

test("including the launch changes all three measures and the trend line", () => {
  const [a, b] = relationships
  assert.ok(a && b && a.n === 12 && b.n === 13)
  assert.ok(a.r > 0.86 && b.r < 0.17 && a.rho > b.rho && a.tau > b.tau && a.slope > b.slope)
})

test("the shorter schedule sells fewer records overall and more per hour", () => {
  const hosted = schedule.totals.find(t => t.host)!
  const self = schedule.totals.find(t => !t.host)!
  assert.ok(hosted.sales! < self.sales! && schedule.ratio > 1)
  assert.ok(schedule.lower < 1 && schedule.upper > 1)
  for (const { staffed, hours, expected } of schedule.plans) {
    const observed = staffed ? hosted : self
    assert.ok(Math.abs(expected - hours * observed.sales! / observed.hours!) < 1e-10)
  }
})

test("every prediction band contains the mean interval and targets the same fitted line", () => {
  for (const { visitors, estimate, mean, next } of bands) {
    assert.ok(next[0] < mean[0] && mean[0] < estimate && mean[1] > estimate && next[1] > mean[1])
    if (visitors === 30) {
      assert.equal(estimate.toFixed(2), "8.34")
      assert.deepEqual(next.map(n => n.toFixed(2)), ["4.78", "11.90"])
    }
  }
})
