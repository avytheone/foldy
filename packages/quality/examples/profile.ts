import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const rows = Frame.fromRows([{ sku: "A" }, { sku: "A" }, { sku: "A" }, { sku: null }])
const profile = await Effect.runPromise(rows.pipe(Quality.profile("sku"), Effect.provide(Frame.local)))
const report = Quality.assess(profile, {
  minRows: 1,
  columns: { sku: { required: true, unique: true } },
})
console.log(JSON.stringify({ rows: profile.rows, ...profile.columns.sku, passed: report.passed }))
