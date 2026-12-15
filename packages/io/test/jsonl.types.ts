import { Context, Effect, FileSystem, type Schema, Stream } from "effect"
import { Columns, Frame, type Executor, type FrameError } from "@foldy/frame"
import { expectTypeOf } from "vitest"
import { Source, type RecordError, type SourceError } from "@foldy/io"

class Decode extends Context.Service<Decode, number>()("test/io/Decode") { }
class Encode extends Context.Service<Encode, number>()("test/io/Encode") { }
type Row = { readonly id: string; readonly minutes: number }
type Encoded = { readonly wire_id: string; readonly minutes: string }

export function contract(schema: Schema.ConstraintCodec<Row, Encoded, Decode, Encode>) {
  const input = Source.jsonl("calls.jsonl", { schema })
  expectTypeOf(input).toEqualTypeOf<Frame<Row, SourceError | RecordError, FileSystem.FileSystem | Decode>>()
  expectTypeOf(Frame.check(input)).toEqualTypeOf<Effect.Effect<void, FrameError, Executor>>()
  expectTypeOf(Frame.collect(input)).toEqualTypeOf<Effect.Effect<ReadonlyArray<Row>, SourceError | RecordError | FrameError, Decode | Executor | FileSystem.FileSystem>>()
  expectTypeOf(Frame.stream(input)).toEqualTypeOf<Stream.Stream<Row, SourceError | RecordError | FrameError, Decode | Executor | FileSystem.FileSystem>>()
  // @ts-expect-error A decoder and engine alone cannot open a file.
  Effect.runPromise(Frame.collect(input).pipe(Effect.provide(Frame.local), Effect.provideService(Decode, 2)))
  // @ts-expect-error There is no implicit schema or unchecked cast from JSON to A.
  Source.jsonl("calls.jsonl")
  // @ts-expect-error Missing fields must never be silently filled with null.
  Source.jsonl("calls.jsonl", { schema, missingField: "null" })
  // @ts-expect-error Reading still requires the decoding service, not the encoding service.
  Effect.runPromise(Frame.collect(input).pipe(Effect.provide(Frame.local), Effect.provide(FileSystem.layerNoop({})), Effect.provideService(Encode, 2)))
  // @ts-expect-error Encoded field names are not decoded row columns.
  input.pipe(Columns.select($ => ({ id: $.wire_id })))
}
