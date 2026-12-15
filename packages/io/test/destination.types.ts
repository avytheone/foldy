import { Context, Effect, type FileSystem, type Layer, type Path, Schema, type Sink, type Stream } from "effect"
import { type Executor, Frame, type FrameError, type InvalidPlan } from "@foldy/frame"
import { Destination, type FileError, FileWriter, type RecordError, Source, type SourceError } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"
import { expectTypeOf } from "vitest"

class Decode extends Context.Service<Decode, number>()("test/Decode") { }
class Encode extends Context.Service<Encode, string>()("test/Encode") { }
class Input extends Context.Service<Input, string>()("test/Input") { }
class Transport extends Context.Service<Transport, string>()("test/Transport") { }
type Row = { readonly n: number }
type Wire = { readonly wire_n: string }

expectTypeOf(FileWriter.layer).toEqualTypeOf<Layer.Layer<FileWriter, never, FileSystem.FileSystem | Path.Path>>()
expectTypeOf(NodeFiles.layerFileSystem).toEqualTypeOf<Layer.Layer<FileSystem.FileSystem>>()
expectTypeOf(NodeFiles.layerWriter).toEqualTypeOf<Layer.Layer<FileWriter>>()
expectTypeOf(NodeFiles.layer).toEqualTypeOf<Layer.Layer<FileWriter | FileSystem.FileSystem>>()

export function types(
  schema: Schema.ConstraintCodec<Row, Wire, Decode, Encode>,
  bytes: Stream.Stream<Uint8Array, "offline", Input>,
  sink: Sink.Sink<number, Uint8Array, never, "rejected", Transport>,
) {
  const csv = Destination.csv("file.csv", { schema, columns: ["wire_n"] })
  const jsonl = Destination.jsonl("file.jsonl", { schema })
  type Output = Sink.Sink<void, Row, never, FileError | RecordError, Encode | FileWriter>
  expectTypeOf(csv).toEqualTypeOf<Output>()
  expectTypeOf(jsonl).toEqualTypeOf<Output>()
  const encoded = Destination.csv({ name: "wire", sink }, { schema, columns: ["wire_n"] })
  type Bytes = Sink.Sink<number, Row, never, InvalidPlan | RecordError | "rejected", Encode | Transport>
  expectTypeOf(encoded).toEqualTypeOf<Bytes>()
  expectTypeOf(Destination.jsonl({ name: "wire", sink }, { schema })).toEqualTypeOf<Bytes>()
  const source = Source.csv({ bytes, name: "test" }, { schema })
  type Plan = Frame<Row, RecordError | SourceError | "offline", Decode | Input>
  expectTypeOf(source).toEqualTypeOf<Plan>()
  expectTypeOf(Source.jsonl({ bytes, name: "test" }, { schema })).toEqualTypeOf<Plan>()
  expectTypeOf(source.pipe(Frame.run(encoded))).toEqualTypeOf<Effect.Effect<
    number, FrameError | SourceError | RecordError | "offline" | "rejected", Input | Encode | Decode | Executor | Transport
  >>()
  expectTypeOf(source.pipe(Frame.run(jsonl))).toEqualTypeOf<Effect.Effect<
    void, FrameError | FileError | SourceError | RecordError | "offline", Decode | Input | Encode | Executor | FileWriter
  >>()
  // @ts-expect-error CSV names refer to encoded fields.
  Destination.csv("file", { schema, columns: ["n"] })
  // @ts-expect-error A byte sink does not accept a file publication mode.
  Destination.jsonl({ name: "wire", sink }, { schema, mode: "replace" })
  // @ts-expect-error The transport must accept bytes.
  Destination.csv({ name: "rows", sink: csv }, { schema, columns: ["wire_n"] })
  // @ts-expect-error Numbers in CSV need an explicit string codec.
  Destination.csv("file", { schema: Schema.Struct({ n: Schema.Number }), columns: ["n"] })
  // @ts-expect-error Field n has not been decoded yet.
  Frame.fromRows([{ wire_n: "1" }]).pipe(Frame.run(csv))
  // @ts-expect-error A file sink requires FileWriter.
  Effect.runPromise(Frame.run(Frame.fromRows([{ n: 7 }]), csv).pipe(Effect.provide(Frame.local), Effect.provideService(Encode, "")))
}
