import assert from "node:assert/strict"
import test from "node:test"
import { stages } from "../src/demos/pipeline.ts"

test("route report counts the measured population and exposes the alternative denominator", () => {
  const [calls, known, timed, grouped, all] = stages
  assert.deepEqual(calls.rows.map(row => row.delay), [7, null, 5, 2])
  assert.deepEqual(known.rows.map(row => row.delay), [7, 5, 2])
  assert.deepEqual(timed.rows.map(row => row.late), [true, false, false])
  assert.deepEqual(grouped.rows, [{ route: "M2", n: 1, lateShare: 0 }, { route: "T7", n: 2, lateShare: 0.5 }])
  assert.deepEqual(all.rows[1], { route: "T7", n: 3, lateShare: 0.5 })
  assert.ok(grouped.nodes.includes("requireValues"))
  assert.ok(!all.nodes.includes("requireValues"))
})
