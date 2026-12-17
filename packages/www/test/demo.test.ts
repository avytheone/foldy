import assert from "node:assert/strict"
import test from "node:test"
import { feed, filters, joins, markdowns, offers, order, separate, shared, stock, tills } from "../src/demos/data.ts"

test("the price and stock thresholds filter tags but preserve the entire catalog on update", () => {
  assert.deepEqual(markdowns[0]!.map(step => step.selected.length), [3, 2, 2, 1, 1, 0])
  assert.deepEqual(markdowns.map(steps => steps.find(step => step.minPrice === 20)!.selected.length), [2, 1, 1, 0])
  for (const { minPrice, minCopies, selected, revised } of markdowns.flat()) {
    const matches = (row: typeof offers[number]) => row.price !== null && row.price >= minPrice && row.copies >= minCopies
    assert.deepEqual(selected, offers.filter(matches).map(({ title, price }) => ({ title, price })))
    assert.deepEqual(revised, offers.map(row => matches(row) ? { ...row, price: row.price! - 2 } : row))
  }
})

test("the shelf and the quote match the guide's stated order", () => {
  assert.equal(stock.length, 4)
  assert.deepEqual(filters.map(rows => rows.length), [0, 1, 2, 3, 3, 3, 4])
  assert.deepEqual(filters[2]?.map(row => row.title), ["Relay", "Orbit"])
  assert.deepEqual(order.totals, [{ records: 9, cents: 11600 }])
})

test("a missing or duplicate price changes the result as shown", () => {
  const missing = joins[1]!
  assert.ok(missing.left._tag === "Success" && missing.inner._tag === "Success")
  assert.equal(missing.left.success[0]?.cents, null)
  assert.equal(missing.inner.success.length, 1)
  for (const result of [joins[2]!.left, joins[2]!.inner]) {
    assert.ok(result._tag === "Failure")
    assert.equal(result.failure._tag, "DataViolation")
  }
})

test("the plan checks without a till, then the supplied layer determines the result", () => {
  assert.deepEqual(tills.open, [{ title: "Orbit", units: 2 }])
  assert.ok("reason" in tills.closed)
  assert.equal(tills.closed.reason, "TillOffline")
})

test("the late failure and snapshot illustrations follow actual runs", () => {
  assert.deepEqual(feed.seen, ["Orbit", "Dunes"])
  assert.deepEqual(feed.preview.map(sale => sale.title), feed.seen)
  assert.equal(feed.streamError, "SchemaError")
  assert.equal(feed.collectError, "SchemaError")
  assert.equal(separate.reads, 2)
  assert.equal(separate.totals[0]!.units, 4)
  assert.equal(shared.reads, 1)
  assert.equal(shared.totals[0]!.units, 2)
})
