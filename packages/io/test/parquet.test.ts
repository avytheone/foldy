import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import { FileWriter, Parquet } from "@foldy/io"
import * as files from "@foldy/io/files"
import { expect, test } from "vitest"

test("a scan captures column names and leaves the file to the chosen executor", async () => {
  const columns = { title: true, units: true } as const
  const input = Parquet.scan<{ title: string; units: number }>("sales.parquet", columns)
  Object.assign(columns, { extra: true })
  expect(Frame.explain(input)).toMatchObject({
    nodes: [{ kind: "file.parquet", fields: ["title", "units"] }],
    requires: ["file.parquet"],
  })

  const read = Frame.collect(input)
  const executor = Layer.succeed(Frame.Executor, Frame.Executor.make({
    check: () => Effect.void,
    execute: plan => {
      expect(plan).toMatchObject({
        _tag: "External",
        source: { kind: files.parquetKind, location: "sales.parquet", columns: ["title", "units"] },
      })
      return Effect.succeed([{ title: "Relay", units: 2 }])
    },
  }))
  expect(await Effect.runPromise(read.pipe(Effect.provide(executor)))).toEqual([{ title: "Relay", units: 2 }])
  expect(await Effect.runPromise(read.pipe(Effect.provide(Frame.local), Effect.flip)))
    .toMatchObject({ _tag: "UnsupportedOperation", operation: "file.parquet" })
})

test("both IO entry points share native targets and the file writer", () => {
  expect(files.FileWriter).toBe(FileWriter)
  expect(files.Parquet).toBe(Parquet)
  const target = Parquet.target("report.parquet")
  expect(target).toEqual({ kind: "file", format: "parquet", path: "report.parquet", mode: "create" })
  expect(Object.isFrozen(target)).toBe(true)
  expect(Parquet.target(target.path, { mode: "replace" })).toEqual({ ...target, mode: "replace" })
})
