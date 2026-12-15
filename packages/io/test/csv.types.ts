import { Context, Effect, FileSystem, type Schema, type Stream } from "effect"
import { Columns, Frame, type Executor, type FrameError } from "@foldy/frame"
import { expectTypeOf } from "vitest"
import { Source, type RecordError, type SourceError } from "@foldy/io"

class Decode extends Context.Service<Decode, number>()("test/csv/Decode") { }
class Encode extends Context.Service<Encode, number>()("test/csv/Encode") { }
type Row = { readonly n: number }

export function contract(schema: Schema.ConstraintCodec<Row, { raw_n: string }, Decode, Encode>) {
  const input = Source.csv("calls.csv", { schema, delimiter: ";", header: true })
  expectTypeOf(input).toEqualTypeOf<Frame<Row, SourceError | RecordError, FileSystem.FileSystem | Decode>>()
  expectTypeOf(Frame.check(input)).toEqualTypeOf<Effect.Effect<void, FrameError, Executor>>()
  expectTypeOf(Frame.collect(input)).toEqualTypeOf<Effect.Effect<ReadonlyArray<Row>, SourceError | RecordError | FrameError, Decode | Executor | FileSystem.FileSystem>>()
  expectTypeOf(Frame.stream(input)).toEqualTypeOf<Stream.Stream<Row, SourceError | RecordError | FrameError, Decode | Executor | FileSystem.FileSystem>>()
  // @ts-expect-error A decoder and engine alone cannot open a file.
  Effect.runPromise(Frame.collect(input).pipe(Effect.provide(Frame.local), Effect.provideService(Decode, 2)))
  // @ts-expect-error The schema is required, not inferred from sample rows.
  Source.csv("calls.csv")
  // @ts-expect-error Headerless CSV is not supported.
  Source.csv("calls.csv", { schema, header: false })
  // @ts-expect-error Reading requires the decoding service, not the encoding service.
  Effect.runPromise(Frame.collect(input).pipe(Effect.provide(Frame.local), Effect.provide(FileSystem.layerNoop({})), Effect.provideService(Encode, 1)))
  // @ts-expect-error Expressions reference decoded column names.
  input.pipe(Columns.select($ => ({ n: $.raw_n })))
}
