import { expect, layer } from "@effect/vitest"
import { Deferred, Effect, Fiber, FileSystem, PlatformError, Schema, Sink, Stream } from "effect"
import { Columns, type Executor, Frame } from "@foldy/frame"
import { Source } from "@foldy/io"

const path = "data.txt"

function trackedFile(content: string | Error) {
  const handles = { opened: 0, closed: 0 }
  const files = FileSystem.layerNoop({
    stream: file => Stream.unwrap(Effect.acquireRelease(Effect.sync(() => {
      expect(file).toBe(path)
      handles.opened++
      return typeof content === "string" ? Stream.succeed(new TextEncoder().encode(content))
        : Stream.fail(PlatformError.systemError({ _tag: "Unknown", module: "FileSystem", method: "read", cause: content }))
    }), () => Effect.sync(() => { handles.closed++ }))),
  })
  return { handles, files }
}

for (const format of ["jsonl", "csv"] as const) {
  const schema = Schema.Struct({ n: format === "jsonl" ? Schema.Finite : Schema.FiniteFromString })
  const contents = format === "jsonl" ? '{"n":1}\n{"n":2}\n{"n":3}' : 'n\n1\n2\n3'
  const input = Source[format](path, { schema })

  layer(Frame.local)(`${format} source resources`, it => {
    it.effect("closes the subscription after reading, short output, limits and sink errors", () => Effect.gen(function*() {
      const { handles, files } = trackedFile(contents)
      const reads: ReadonlyArray<Effect.Effect<unknown, unknown, Executor | FileSystem.FileSystem>> = [
        Frame.collect(input), Frame.preview(input, { rows: 1 }), Frame.collect(input.pipe(Frame.limit(1))),
        Stream.runCollect(Frame.stream(input).pipe(Stream.take(1))), Frame.collect(input, { maxRows: 1 }).pipe(Effect.flip),
        input.pipe(Frame.run(Sink.forEach(() => Effect.fail("stop"))), Effect.flip),
      ]
      for (const [i, read] of reads.entries()) {
        yield* read.pipe(Effect.provide(files))
        expect(handles).toEqual({ opened: i + 1, closed: i + 1 })
      }
      yield* Frame.check(input)
      yield* Frame.preview(input, { rows: 0 }).pipe(Effect.provide(files))
      yield* Frame.collect(input.pipe(Frame.limit(0))).pipe(Effect.provide(files))
      expect(handles).toEqual({ opened: reads.length, closed: reads.length })
    }))

    it.effect("closes the subscription on syntax, schema, size and computation errors", () => Effect.gen(function*() {
      const invalid = format === "jsonl"
        ? ['not-json', '{"n":"bad"}', '{"n":1,"padding":"' + 'x'.repeat(80) + '"}']
        : ['n\n"unclosed', 'n\nbad', 'n\n' + 'x'.repeat(80)]
      for (const content of invalid) {
        const { handles, files } = trackedFile(content)
        const query = Source[format](path, { schema, maxRecordBytes: 64 })
        expect(yield* Frame.collect(query).pipe(Effect.flip, Effect.provide(files))).toMatchObject({ _tag: "RecordError" })
        expect(handles).toEqual({ opened: 1, closed: 1 })
      }
      const { handles, files } = trackedFile(contents)
      const query = input.pipe(Columns.derive($ => ({ n: $.n.div(0) })))
      expect(yield* Frame.collect(query).pipe(Effect.flip, Effect.provide(files))).toMatchObject({ _tag: "DataViolation" })
      expect(handles).toEqual({ opened: 1, closed: 1 })
    }))

    it.effect("preserves the cause of a read error", () => Effect.gen(function*() {
      const cause = new Error("failed read")
      const { handles, files } = trackedFile(cause)
      expect(yield* Frame.collect(input).pipe(Effect.flip, Effect.provide(files))).toMatchObject({
        _tag: "SourceError", operation: "read", file: path, cause,
      })
      expect(handles).toEqual({ opened: 1, closed: 1 })
    }))

    it.effect("closes the subscription when interrupted in the decoder", () => Effect.gen(function*() {
      const { handles, files } = trackedFile(contents)
      const entered = yield* Deferred.make<void>()
      const waiting = schema.pipe(Schema.middlewareDecoding(decode => decode.pipe(
        Effect.tap(() => Deferred.succeed(entered, undefined)), Effect.tap(() => Effect.never),
      )))
      const query = Source[format](path, { schema: waiting })
      const fiber = yield* Frame.collect(query).pipe(Effect.provide(files), Effect.forkScoped)
      yield* Deferred.await(entered)
      expect(handles).toEqual({ opened: 1, closed: 0 })
      yield* Fiber.interrupt(fiber)
      expect(handles).toEqual({ opened: 1, closed: 1 })
    }))
  })
}
