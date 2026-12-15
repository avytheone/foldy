import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Frame, Rows } from "@foldy/frame"
import { Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"
import { Polars } from "@foldy/polars"
import { Effect, FileSystem, Layer, Schema } from "effect"
import pl from "nodejs-polars"
import { expect, test } from "vitest"
import { assessShop, compareSources } from "../examples/source-parity.ts"

const local = Layer.merge(Frame.local, NodeFiles.layerFileSystem)

test("all four inputs preserve zeros, missing counts, day order and daily weights", async () => {
  const directory = await mkdtemp(join(tmpdir(), "daily-parity-"))
  try {
    const csv = join(directory, "data.csv"), jsonl = join(directory, "data.jsonl"), parquet = join(directory, "data.parquet")
    const rows = [
      { shop: "M", week: "B", day: "08", units: 6 },
      { shop: "M", week: "A", day: "02", units: 0 },
      { shop: "M", week: "A", day: "01", units: 7 },
      { shop: "M", week: "A", day: "01", units: null },
      { shop: "M", week: "B", day: "09", units: null },
      { shop: "M", week: "A", day: "01", units: 5 },
      { shop: "X", week: "A", day: "02", units: 20 },
    ]
    const reversed = rows.toReversed()
    await writeFile(csv, ["shop,week,day,units", ...reversed.map(r => `${r.shop},${r.week},${r.day},${r.units}`)].join("\n"))
    await writeFile(jsonl, rows.map(r => JSON.stringify(r)).join("\n"))
    pl.DataFrame(reversed).withColumns(pl.col("units").cast(pl.Float64)).writeParquet(parquet)
    const reports = await Effect.runPromise(compareSources({ rows, csv, jsonl, parquet }, "M", 4).pipe(Effect.provide(local)))
    const expected = {
      days: [
        { week: "A", day: "01", bulkShare: 0.5 }, { week: "A", day: "02", bulkShare: 0 },
        { week: "B", day: "08", bulkShare: 1 }, { week: "B", day: "09", bulkShare: null },
      ],
      interval: { mean: 0.5, lower: 0.25, upper: 1 },
    }
    for (const format of ["rows", "csv", "jsonl", "parquet"] as const) expect(reports[format]).toEqual(expected)
    const truncated = await Effect.runPromise(compareSources({ rows, csv, jsonl, parquet }, "M", 3).pipe(Effect.flip, Effect.provide(local)))
    expect(truncated).toMatchObject({ _tag: "OutputLimitExceeded", maxRows: 3 })
    const unmeasured = await Effect.runPromise(assessShop(Frame.fromRows(rows.filter(r => r.units === null)), "M", 2).pipe(Effect.provide(Frame.local)))
    expect(unmeasured.interval).toBeNull()
    expect(unmeasured.days.map(d => d.bulkShare)).toEqual([null, null])
  } finally { await rm(directory, { recursive: true, force: true }) }
})

test("combines CSV and JSONL locally using decoded keys from both branches", async () => {
  const dir = await mkdtemp(join(tmpdir(), "mixed-local-"))
  try {
    const csv = join(dir, "ids.csv"), jsonl = join(dir, "ids.jsonl")
    await writeFile(csv, "wire_id\n7\n8\n")
    await writeFile(jsonl, '{"id":7}\n')
    const a = Source.csv(csv, { schema: Schema.Struct({ id: Schema.FiniteFromString }).pipe(Schema.encodeKeys({ id: "wire_id" })) })
    const b = Source.jsonl(jsonl, { schema: Schema.Struct({ id: Schema.Finite }) })
    const joined = a.pipe(Frame.join(b, { on: ["id"], how: "inner", cardinality: "many-to-one" }))
    const united = Frame.concat(a, b).pipe(Frame.distinct("id"), Rows.orderBy($ => [$.id.asc()]))
    const result = await Effect.runPromise(Effect.all({ joined: Frame.collect(joined), united: Frame.collect(united) }).pipe(Effect.provide(local)))
    expect(result).toEqual({ joined: [{ id: 7 }], united: [{ id: 7 }, { id: 8 }] })
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test("rejects mixed CSV + Parquet plans before reading or creating any files", async () => {
  const dir = await mkdtemp(join(tmpdir(), "mixed-plan-"))
  try {
    const a = Source.csv(join(dir, "missing.csv"), { schema: Schema.Struct({ id: Schema.String }) })
    const b = Polars.scanParquet<{ id: string }>(join(dir, "missing.parquet"), { id: true })
    const sink = Polars.sinkParquet(join(dir, "output.parquet"))
    for (const [left, right] of [[a, b], [b, a]] as const) {
      for (const query of [Frame.concat(left, right), left.pipe(Frame.join(right, { on: ["id"], how: "left", cardinality: "many-to-one" }))]) {
        for (const [layer, operation] of [[Frame.local, "polars.parquet"], [Polars.layer, "frame.fromStream"]] as const) {
          const program = Effect.all([Effect.flip(Frame.check(query)), Effect.flip(Frame.preview(query, { rows: 0 }))])
          const failures = await Effect.runPromise(program.pipe(Effect.provide(layer), Effect.provide(FileSystem.layerNoop({}))))
          for (const failure of failures) expect(failure).toMatchObject({ _tag: "UnsupportedOperation", operation })
        }
        const failure = await Effect.runPromise(Frame.write(query, sink).pipe(Effect.flip, Effect.provide(Polars.layer), Effect.provide(FileSystem.layerNoop({}))))
        expect(failure).toMatchObject({ _tag: "UnsupportedOperation", operation: "frame.fromStream" })
      }
    }
    expect(await readdir(dir)).toEqual([])
  } finally { await rm(dir, { recursive: true, force: true }) }
})
