import { Effect } from "effect"
import { Columns, Frame, Rows } from "@foldy/frame"

const till = Frame.fromRows([
  { id: 21, revision: 1, title: "Relay", units: 2 },
  { id: 22, revision: 1, title: "Orbit", units: 1 },
])

// The till was offline. The export repeats order 22 with a corrected quantity.
const upload = Frame.fromRows([
  { receipt: 22, version: 2, album: "Orbit", count: 2 },
  { receipt: 23, version: 1, album: "Dunes", count: 1 },
]).pipe(Columns.select($ => ({
  id: $.receipt, revision: $.version, title: $.album, units: $.count,
})))

const sales = Frame.concat(till, upload).pipe(
  Rows.orderBy($ => [$.revision.asc(), $.id.asc()]),
  Rows.dropDuplicates({ by: ["id"], keep: "last" }),
  Rows.orderBy($ => [$.id.asc()]),
)

console.table(await Effect.runPromise(Frame.collect(sales).pipe(Effect.provide(Frame.local))))
