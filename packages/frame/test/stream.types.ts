import { Context, Effect, type Schema, Stream } from "effect"
import { expectTypeOf } from "vitest"
import { Frame, type Executor, type FrameError, type PlanView } from "@foldy/frame"

class Feed extends Context.Service<Feed, string>()("test/stream/Feed") { }
class Decoder extends Context.Service<Decoder, number>()("test/stream/Decoder") { }
class Archive extends Context.Service<Archive, string>()("test/stream/Archive") { }

interface Encoded { readonly wireId: string; readonly seconds: string }
interface Arrival { readonly id: string; readonly delay: number }

type SourceError = "feed-disconnected"
type InputErrors = SourceError | Schema.SchemaError
type InputServices = Feed | Decoder
type ReadErrors = InputErrors | FrameError
type ReadServices = InputServices | Executor

export function streamContract(source: Stream.Stream<unknown, SourceError, Feed>,
  schema: Schema.ConstraintCodec<Arrival, Encoded, Decoder, Archive>) {
  const input = Frame.fromStream(source, { schema })
  expectTypeOf(input).toEqualTypeOf<Frame<Arrival, InputErrors, InputServices>>()
  expectTypeOf(Frame.check(input)).toEqualTypeOf<Effect.Effect<void, FrameError, Executor>>()
  expectTypeOf(Frame.explain(input)).toEqualTypeOf<PlanView>()
  expectTypeOf(Frame.collect(input)).toEqualTypeOf<Effect.Effect<ReadonlyArray<Arrival>, ReadErrors, ReadServices>>()

  const rows = Frame.stream(input)
  const typed = Frame.fromStream(rows)
  expectTypeOf(typed).toEqualTypeOf<Frame<Arrival, ReadErrors, ReadServices>>()
  expectTypeOf(Frame.fromStream(Stream.succeed<Arrival>({ id: "M", delay: 7 }))).toEqualTypeOf<Frame<Arrival>>()
  expectTypeOf(rows).toEqualTypeOf<Stream.Stream<Arrival, ReadErrors, ReadServices>>()
  const read = Stream.runForEach(rows, row => Effect.succeed(row.delay.toFixed()))
  expectTypeOf(read).toEqualTypeOf<Effect.Effect<void, ReadErrors, ReadServices>>()

  // @ts-expect-error Unknown input records require a schema.
  Frame.fromStream(source)
  // @ts-expect-error A stream of scalar values is not a stream of rows.
  Frame.fromStream(Stream.make("unparsed"))
  // @ts-expect-error Subscribers see decoded rows.
  Stream.runForEach(rows, (row: Encoded) => Effect.succeed(row.seconds))
  // @ts-expect-error Checking requires only Executor. Reading also requires Feed and Decoder.
  Effect.runPromise(Effect.provide(read, Frame.local))
  // @ts-expect-error The stream preserves the source error.
  const withoutSourceError: Stream.Stream<Arrival, Schema.SchemaError | FrameError, ReadServices> = rows
  // @ts-expect-error Reading preserves decoding errors.
  const withoutSchemaError: Effect.Effect<void, SourceError | FrameError, ReadServices> = read
  // @ts-expect-error An encoding service cannot replace a decoding service on read.
  const withoutDecoder: Effect.Effect<void, ReadErrors, Feed | Archive | Executor> = read
  // @ts-expect-error Subscription still requires an executor.
  const withoutExecutor: Stream.Stream<Arrival, ReadErrors, InputServices> = rows
  void [withoutSourceError, withoutSchemaError, withoutDecoder, withoutExecutor]
}
