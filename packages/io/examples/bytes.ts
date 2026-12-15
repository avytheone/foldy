import { Effect, Schema, Sink, Stream } from "effect"
import { Frame, Rows } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"

// The network split one title across two chunks.
const bytes = Stream.make('{"title":"Orbit","copies":4}\n{"title":"Re', 'lay","copies":1}\n').pipe(Stream.encodeText)
const album = Schema.Struct({ title: Schema.String, copies: Schema.Finite })
const csv = Destination.csv({ name: "response", sink: Sink.collect<Uint8Array>() }, {
  schema: Schema.Struct({ title: Schema.String, copies: Schema.FiniteFromString }),
  columns: ["title", "copies"],
})
const report = Source.jsonl({ name: "stock", bytes }, { schema: album }).pipe(
  Rows.where($ => $.copies.lt(3)),
  Frame.run(csv),
  Effect.flatMap(chunks => Stream.fromIterable(chunks).pipe(Stream.decodeText(), Stream.mkString)),
)

// This tiny example collects the response in memory. A real sink can send it chunk by chunk.
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
