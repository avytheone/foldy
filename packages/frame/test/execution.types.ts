import { Context, Effect, Schema, Sink, type Stream } from "effect"
import { expectTypeOf } from "vitest"
import { Frame } from "@foldy/frame"

class Feed extends Context.Service<Feed, string>()("test/Feed") { }
class Decode extends Context.Service<Decode, number>()("test/Decode") { }
class Encode extends Context.Service<Encode, number>()("test/Encode") { }
type Row = { readonly minutes: number }
type Wire = { readonly delay: string }
type InputError = "offline" | Schema.SchemaError
type Read = Effect.Effect<ReadonlyArray<Row>, InputError | Frame.Failure, Feed | Decode | Frame.Executor>

export function collectGeneric<A extends object, E, R>(plan: Frame<A, E, R>):
  Effect.Effect<ReadonlyArray<A>, E | Frame.Failure, R | Frame.Executor> {
  return plan.pipe(Frame.collect)
}

export function contract(
  schema: Schema.ConstraintCodec<Row, Wire, Decode, Encode>,
  read: Effect.Effect<unknown, "offline", Feed>,
  sink: Sink.Sink<string, Row, never, "rejected", Encode>,
) {
  const plan = Frame.fromEffect(read, { schema }).pipe(Frame.where($ => $.minutes.gt(5)))
  expectTypeOf<Frame.Row<typeof plan>>().toEqualTypeOf<Row>()
  expectTypeOf<Frame.Error<typeof plan>>().toEqualTypeOf<InputError>()
  expectTypeOf<Frame.Services<typeof plan>>().toEqualTypeOf<Feed | Decode>()
  expectTypeOf(Frame.fromRows([{ delay: "3" }], { schema })).toEqualTypeOf<Frame<Row, Schema.SchemaError, Decode>>()
  expectTypeOf(Frame.fromEffect(Effect.succeed([{ minutes: 3 }]))).toEqualTypeOf<Frame<{ minutes: number }>>()
  expectTypeOf(plan.pipe(Frame.check)).toEqualTypeOf<Effect.Effect<void, Frame.Failure, Frame.Executor>>()
  expectTypeOf(plan.pipe(Frame.collect)).toEqualTypeOf<Read>()
  expectTypeOf(plan.pipe(Frame.collect())).toEqualTypeOf<Read>()
  expectTypeOf(plan.pipe(Frame.collect({ maxRows: 10 }))).toEqualTypeOf<Read>()
  expectTypeOf(plan.pipe(Frame.preview({ rows: 1 }))).toEqualTypeOf<Read>()
  expectTypeOf(plan.pipe(Frame.stream)).toEqualTypeOf<Stream.Stream<Row, Frame.Failure | InputError, Frame.Executor | Feed | Decode>>()
  expectTypeOf(plan.pipe(Frame.write(Frame.fileTarget("parquet", "calls"))))
    .toEqualTypeOf<Effect.Effect<void, InputError | Frame.Failure, Feed | Decode | Frame.Executor>>()
  expectTypeOf(plan.pipe(Frame.series($ => $.minutes), Frame.quantile(0.9, { method: "linear", empty: "null" })))
    .toEqualTypeOf<Effect.Effect<number | null, InputError | Frame.Failure, Feed | Decode | Frame.Executor>>()
  type Write = Effect.Effect<string, InputError | Frame.Failure | "rejected", Feed | Decode | Encode | Frame.Executor>
  expectTypeOf(plan.pipe(Frame.run(sink))).toEqualTypeOf<Write>()
  expectTypeOf(Frame.run(plan, sink)).toEqualTypeOf<Write>()
  expectTypeOf(plan.pipe(Frame.run(Sink.drain))).toEqualTypeOf<Effect.Effect<void, InputError | Frame.Failure, Frame.Executor | Feed | Decode>>()
  const scoped = plan.pipe(Frame.withMaterialized(snapshot => Effect.gen(function*() {
    yield* Encode
    const copy = yield* Frame.materialize(snapshot)
    return yield* copy.pipe(Frame.collect)
  })))
  expectTypeOf(scoped).toEqualTypeOf<Effect.Effect<readonly Row[], InputError | Frame.Failure, Feed | Decode | Encode | Frame.Executor>>()
  // @ts-expect-error Decode an unknown response before accessing its rows.
  Frame.fromEffect(read)
  // @ts-expect-error The encoded row requires delay.
  Frame.fromRows([{ minutes: 3 }], { schema })
  // @ts-expect-error The sink requires different fields.
  plan.pipe(Frame.run(Sink.head<Wire>()))
  // @ts-expect-error The data-first sink also requires different fields.
  Frame.run(plan, Sink.head<Wire>())
  // @ts-expect-error A streaming sink and a native target are distinct.
  Frame.write(plan, sink)
  // @ts-expect-error The encoder is still required after providing the source and decoder.
  const unprovided: Effect.Effect<string, unknown, Frame.Executor | Feed | Decode> = Frame.run(plan, sink)
  void unprovided
}
