import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { observations } from "../src/demos/inference.ts"
import { inferences } from "../src/docs/reference/catalog.ts"

test("the compiler distinguishes two pipelines that return identical rows", () => {
  const [first, second, third] = inferences
  assert.ok(first && second && third)
  assert.deepEqual(observations, [[{ id: "T7", late: true }], [{ id: "T7", late: true }]])
  assert.deepEqual(first.types.at(-1), { name: "result", fields: ["id: string", "late: boolean"] })
  assert.deepEqual(second.types.at(-1), { name: "result", fields: ["id: string", "late: boolean | null"] })
  assert.ok(second.types[1]?.fields.includes("delay: number"))
  assert.equal(first.problem, undefined)
  assert.equal(second.problem, undefined)
  assert.equal(third.problem?.code, 2339)
  assert.equal(third.code.slice(third.problem.start, third.problem.end), "delay")
  for (const lang of ["", "ru/"]) {
    const text = readFileSync(new URL("../../frame/docs/" + lang + "type-inference.md", import.meta.url), "utf8")
    assert.ok(text.includes(first.code))
  }
})
