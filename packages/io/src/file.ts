import { Cause, Effect, FileSystem, Schema, Stream } from "effect"
import { decodedStream } from "@foldy/frame/adapter"
import { type RecordAddress, RecordError, SourceError } from "./errors.ts"
import { isFilePath, isStreamName } from "./options.ts"

export const DEFAULT_MAX_RECORD_BYTES = 1024 * 1024

/** The name identifies the input in diagnostics. The stream owner handles acquisition and release. */
export interface ByteSource<E = never, R = never> {
  readonly name: string
  readonly bytes: Stream.Stream<Uint8Array, E, R>
}

export type Input = string | ByteSource<unknown, unknown>
export type InputError<I> = I extends ByteSource<infer E, unknown> ? E : never
export type InputServices<I> = I extends ByteSource<unknown, infer R> ? R : FileSystem.FileSystem

export interface RawRecord {
  readonly address: RecordAddress
  readonly value: unknown
}

export interface RecordParser {
  readonly push: (chunk: Uint8Array) => Generator<RawRecord>
  readonly finish: () => Generator<RawRecord>
}

function fileBytes(file: string) {
  return Stream.unwrap(FileSystem.FileSystem.useSync(fs => fs.stream(file, { chunkSize: 64 * 1024 }))).pipe(
    Stream.mapError(error => new SourceError({
      file,
      operation: error.reason.method === "open" ? "open" : "read",
      cause: error.reason.cause ?? error,
    })),
  )
}

// Pull one record at a time. After take(1), even the rest of the same byte chunk stays unchecked.
function pullRecords(records: Generator<RawRecord>) {
  return Stream.fromEffectRepeat(Effect.flatMap(Effect.try({
    try: () => records.next(),
    catch: cause => {
      if (cause instanceof RecordError) return cause
      throw cause
    },
  }), next => next.done ? Cause.done() : Effect.succeed(next.value)))
}

export function readRecords<A extends object, E, R, SR>(
  input: string | ByteSource<E, R>,
  schema: Schema.ConstraintDecoder<A, SR>,
  maxRecordBytes: number,
  makeParser: (name: string) => RecordParser | SourceError,
) {
  const isPath = typeof input === "string"
  const name = isPath ? input : input?.name
  const bytes: Stream.Stream<Uint8Array, E | SourceError, R | FileSystem.FileSystem> =
    isPath ? fileBytes(input) : input?.bytes
  const decode = Schema.decodeUnknownEffect(schema)
  const rows = Stream.suspend(() => {
    const valid = isPath ? isFilePath(name) : isStreamName(name) && Stream.isStream(bytes)
    if (!valid || !Number.isSafeInteger(maxRecordBytes) || maxRecordBytes <= 0) {
      return Stream.fail(new SourceError({ file: typeof name === "string" ? name : "", operation: "options",
        cause: new TypeError("Expected a local path or named byte stream and a positive safe maxRecordBytes"),
      }))
    }
    const parser = makeParser(name)
    if (parser instanceof SourceError) return Stream.fail(parser)
    return bytes.pipe(
      Stream.flatMap(chunk => pullRecords(parser.push(chunk))),
      Stream.concat(Stream.suspend(() => pullRecords(parser.finish()))),
      Stream.mapEffect(({ address, value }) =>
        decode(value).pipe(Effect.mapError(cause => new RecordError({ address, reason: "schema", cause })))),
    )
  })
  return decodedStream(rows, schema.ast)
}
