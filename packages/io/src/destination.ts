import { Effect, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { isDelimiter, isStreamName } from "./options.ts"
import { RecordError } from "./errors.ts"
import { type FileError, type FileTarget, FileWriter } from "./file-writer.ts"

export interface JsonlDestinationOptions<A extends object, R = never> {
  readonly schema: Schema.ConstraintCodec<A, object, unknown, R>
  readonly mode?: FileTarget["mode"]
}

type StringKey<I> = Extract<{ [K in keyof I]-?: I[K] extends string ? K : never }[keyof I], string>

export interface CsvDestinationOptions<A extends object, I extends object, R = never> {
  readonly schema: Schema.ConstraintCodec<A, I, unknown, R>
  /** Column names after schema encoding, in output order. */
  readonly columns: readonly [StringKey<NoInfer<I>>, ...ReadonlyArray<StringKey<NoInfer<I>>>]
  readonly delimiter?: string
  readonly mode?: FileTarget["mode"]
}

/** The name identifies the destination in errors. The sink owns the transport and returns its own result. */
export interface ByteDestination<B, E = never, R = never> {
  readonly name: string
  readonly sink: Sink.Sink<B, Uint8Array, never, E, R>
}

type EncodedSink<A, B, E, R> = Sink.Sink<B, A, never, E | Frame.InvalidPlan | RecordError, R>
type FileSink<A, R> = EncodedSink<A, void, FileError, FileWriter | R>
type ForBytes<Options> = Options & { readonly mode?: never }

interface Format<I> {
  readonly header?: string
  readonly line: (encoded: I) => string
}

function destination<B, E, R>(
  output: string | ByteDestination<B, E, R>, mode: FileTarget["mode"] | undefined,
): ByteDestination<B | void, E | FileError, R | FileWriter> {
  if (typeof output === "string") {
    return { name: output, sink: FileWriter.sink({ path: output, mode: mode === undefined ? "create" : mode }) }
  }
  if (mode !== undefined || !isStreamName(output?.name) || !Sink.isSink(output?.sink)) {
    return { name: "", sink: Sink.fail(new Frame.InvalidPlan({ message: "Expected a named byte sink without a file mode" })) }
  }
  return output
}

function records<A extends object, I extends object, R, B, E, SR>(
  { name, sink }: ByteDestination<B, E, SR>, schema: Schema.ConstraintCodec<A, I, unknown, R>, format: Format<I>,
): EncodedSink<A, B, E, R | SR> {
  const encode = Schema.encodeEffect(schema)
  return Sink.fromTransform(upstream => {
    const header = format.header === undefined ? [] : [format.header]
    const bytes = Stream.fromPull(Effect.succeed(upstream)).pipe(
      Stream.mapEffect((row, i) => {
        const address = { file: name, record: i + header.length + 1 }
        return encode(row).pipe(
          Effect.mapError(cause => new RecordError({ address, reason: "schema", cause })),
          Effect.flatMap(value => Effect.try({
            try: () => format.line(value),
            catch: cause => new RecordError({ address, reason: "shape", cause }),
          })),
        )
      }),
      Stream.prepend(header),
      // Batch small text chunks to avoid a system call per record.
      Stream.mapAccum(() => "", (pending, line) => {
        const next = pending + line + "\n"
        return next.length < 64 * 1024 ? [next, []] : ["", [next]]
      }, { onHalt: pending => pending.length ? [pending] : [] }),
      Stream.encodeText,
    )
    return Stream.run(bytes, sink).pipe(Effect.map(result => [result] as const))
  })
}

const isJson = Schema.is(Schema.Json)

function jsonl<A extends object, R>(path: string, options: JsonlDestinationOptions<A, R>): FileSink<A, R>
function jsonl<A extends object, R, B, E, SR>(
  output: ByteDestination<B, E, SR>, options: ForBytes<JsonlDestinationOptions<A, R>>,
): EncodedSink<A, B, E, R | SR>
function jsonl<A extends object, R, B, E, SR>(
  output: string | ByteDestination<B, E, SR>, { schema, mode }: JsonlDestinationOptions<A, R>,
) {
  return records(destination(output, mode), schema, {
    line: encoded => {
      if (encoded === null || typeof encoded !== "object" || Array.isArray(encoded) || !isJson(encoded)) {
        throw new TypeError("JSONL requires a JSON object after encoding")
      }
      return JSON.stringify(encoded)
    },
  })
}

function csv<A extends object, I extends object, R>(path: string, options: CsvDestinationOptions<A, I, R>): FileSink<A, R>
function csv<A extends object, I extends object, R, B, E, SR>(
  output: ByteDestination<B, E, SR>, options: ForBytes<CsvDestinationOptions<A, I, R>>,
): EncodedSink<A, B, E, R | SR>
function csv<A extends object, I extends object, R, B, E, SR>(
  output: string | ByteDestination<B, E, SR>, { schema, columns, delimiter = ",", mode }: CsvDestinationOptions<A, I, R>,
) {
  if (!isDelimiter(delimiter) || !Array.isArray(columns) || columns.length === 0
    || columns.some(key => typeof key !== "string" || !key || !key.isWellFormed()) || new Set(columns).size !== columns.length) {
    return Sink.fail(new Frame.InvalidPlan({ message: "CSV requires a valid delimiter and unique non-empty column names" }))
  }
  const names = [...columns]
  const cell = (value: unknown) => {
    if (typeof value !== "string" || !value.isWellFormed()) throw new TypeError("CSV requires UTF-8 string cells after encoding")
    // A leading U+FEFF in the first header cell could be mistaken for a byte order mark.
    return value.startsWith("\uFEFF") || value.includes(delimiter) || /["\r\n]/.test(value)
      ? '"' + value.replaceAll('"', '""') + '"' : value
  }
  return records(destination(output, mode), schema, {
    header: names.map(cell).join(delimiter),
    line: encoded => {
      if (Object.keys(encoded).length !== names.length || names.some(name => !Object.hasOwn(encoded, name))) {
        throw new TypeError("CSV columns must match the encoded fields")
      }
      return names.map(name => cell(Reflect.get(encoded, name))).join(delimiter)
    },
  })
}

/** Streaming sinks for Frame.run and Stream.run. */
export const Destination = {
  /** Encode one object per line into a byte sink or file. A path needs FileWriter. */
  jsonl,
  /** Write a header and string-encoded cells in the requested column order. A path needs FileWriter. */
  csv,
} as const
