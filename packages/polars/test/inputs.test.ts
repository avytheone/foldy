import { Effect, FileSystem, Layer, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { type RecordError, Source, type SourceError } from "@foldy/io"
import { Polars } from "@foldy/polars"
import { expect, test } from "vitest"

test("path validation rejects URIs before driver access", async () => {
  const check = (path: string) => Frame.check(Polars.scanParquet<{ id: number }>(path, { id: true }))
  const errors = await Effect.runPromise(Effect.forEach(
    ["https://example.invalid/in.parquet", "s3://bucket/in.parquet", "file:///tmp/in.parquet"],
    path => Effect.flip(check(path)),
  ).pipe(Effect.provide(Polars.layerReadOnly)))
  expect(errors.map(error => error._tag)).toEqual(["InvalidPlan", "InvalidPlan", "InvalidPlan"])
})

test("Polars rejects local file and Effect sources before reading", async () => {
  const schema = Schema.Struct({ id: Schema.String })
  const inputs: ReadonlyArray<Frame<typeof schema.Type, Schema.SchemaError | SourceError | RecordError, FileSystem.FileSystem>> = [
    Source.jsonl("missing.jsonl", { schema }),
    Source.csv("missing.csv", { schema }),
    Frame.fromEffect(Effect.die("unexpected read"), { schema }),
  ]
  const files = FileSystem.layerNoop({ stream: () => Stream.die("unexpected open") })
  for (const input of inputs) {
    for (const read of [Frame.check(input), Frame.collect(input), Frame.preview(input, { rows: 0 })]) {
      const error = await Effect.runPromise(Effect.flip(read).pipe(Effect.provide(Layer.merge(Polars.layer, files))))
      expect(error).toMatchObject({
        _tag: "UnsupportedOperation",
        operation: input === inputs[2] ? "frame.fromEffect" : "frame.fromStream",
      })
    }
  }
})
