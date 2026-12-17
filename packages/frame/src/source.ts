import { Effect, type Optic, Schema, type SchemaAST, Stream } from "effect"
import type { Frame } from "./index.ts"
import type { ExternalSource } from "./internal/plan.ts"
import { Query } from "./internal/query.ts"

function rowsPlan<A extends object, E, R>(
  origin: "fromRows" | "fromEffect", read: Effect.Effect<ReadonlyArray<A>, E, R>, schema?: SchemaAST.AST,
): Frame<A, E, R> {
  return new Query({ _tag: "Rows", scope: Symbol(), origin, read, schema })
}

/** Build a frame from typed rows or decode their encoded values with a row schema. */
export function fromRows<A extends object>(rows: ReadonlyArray<A>): Frame<A>
export function fromRows<A extends object, R = never, I = A>(rows: ReadonlyArray<NoInfer<I>>, options: {
  readonly schema: Schema.ConstraintCodec<A, I, R, unknown>
}): Frame<A, Schema.SchemaError, R>
export function fromRows(...args:
  | [ReadonlyArray<object>]
  | [ReadonlyArray<unknown>, { readonly schema: Schema.ConstraintDecoder<object, unknown> }]
) {
  if (args.length === 1) return rowsPlan("fromRows", Effect.succeed(args[0]))
  const [rows, options] = args
  const decode = Schema.decodeUnknownEffect(Schema.Array(options.schema))
  return rowsPlan("fromRows", Effect.suspend(() => decode(rows)), options.schema.ast)
}

/** Make one row in memory per value, replacing the same focus in the original record each time. */
export function vary<S extends object, V>(base: S, lens: Optic.Lens<S, V>, values: ReadonlyArray<NoInfer<V>>): Frame<S> {
  return fromRows(values.map(value => lens.replace(value, base)))
}

/** Read the array on each run. Supply a row schema for untrusted input. */
export function fromEffect<A extends object, E, R>(read: Effect.Effect<ReadonlyArray<A>, E, R>): Frame<A, E, R>
export function fromEffect<A extends object, E, R, SR>(read: Effect.Effect<unknown, E, R>, options: {
  readonly schema: Schema.ConstraintDecoder<A, SR>
}): Frame<A, E | Schema.SchemaError, R | SR>
export function fromEffect(...args:
  | [Effect.Effect<ReadonlyArray<object>, unknown, unknown>]
  | [Effect.Effect<unknown, unknown, unknown>, { readonly schema: Schema.ConstraintDecoder<object, unknown> }]
) {
  if (args.length === 1) return rowsPlan("fromEffect", args[0])
  const [read, options] = args
  const decode = Schema.decodeUnknownEffect(Schema.Array(options.schema))
  return rowsPlan("fromEffect", Effect.flatMap(read, rows => decode(rows)), options.schema.ast)
}

/** Accept a stream of typed records or decode each element with a row schema. */
export function fromStream<A extends object, E, R>(stream: Stream.Stream<A, E, R>): Frame<A, E, R>
export function fromStream<A extends object, E, R, SR>(stream: Stream.Stream<unknown, E, R>, options: {
  readonly schema: Schema.ConstraintDecoder<A, SR>
}): Frame<A, E | Schema.SchemaError, R | SR>
export function fromStream(...args:
  | [Stream.Stream<object, unknown, unknown>]
  | [Stream.Stream<unknown, unknown, unknown>, { readonly schema: Schema.ConstraintDecoder<object, unknown> }]
) {
  if (args.length === 1) return decodedStream(args[0])
  const [stream, options] = args
  const decode = Schema.decodeUnknownEffect(options.schema)
  return decodedStream(Stream.mapEffect(stream, row => decode(row)), options.schema.ast)
}

/** Trusted adapter boundary: rows are already decoded; schema is used only for output column metadata. */
export function decodedStream<A extends object, E, R>(rows: Stream.Stream<A, E, R>, schema?: SchemaAST.AST): Frame<A, E, R> {
  return new Query({ _tag: "Stream", scope: Symbol(), rows, schema })
}

export function external<A extends object>({ kind, location, columns }: ExternalSource): Frame<A> {
  return new Query({ _tag: "External", scope: Symbol(), source: { kind, location, columns: [...columns] } })
}
