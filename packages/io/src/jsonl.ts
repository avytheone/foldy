import type { Schema } from "effect"
import type { Frame } from "@foldy/frame"
import { type RecordError, SourceError } from "./errors.ts"
import { type ByteSource, DEFAULT_MAX_RECORD_BYTES, type Input, type InputError, type InputServices, readRecords } from "./file.ts"
import { jsonlParser } from "./jsonl-reader.ts"

export interface JsonlOptions<A extends object, R = never> {
  readonly schema: Schema.ConstraintDecoder<A, R>
  /** Never fill missing fields with null. Required/optional fields are determined by the schema. */
  readonly missingField?: "reject"
  /** Maximum bytes before LF in a single record, including CR. Default: 1 MiB. */
  readonly maxRecordBytes?: number
}

/** A path requires FileSystem at read time. A byte stream retains its own E and R. */
export function jsonl<A extends object, R, I extends Input = string>(input: I, options: JsonlOptions<A, R>):
  Frame<A, InputError<I> | SourceError | RecordError, R | InputServices<I>>
export function jsonl<A extends object, R, E, SR>(input: string | ByteSource<E, SR>, options: JsonlOptions<A, R>) {
  const { schema, maxRecordBytes = DEFAULT_MAX_RECORD_BYTES, missingField = "reject" } = options
  return readRecords(input, schema, maxRecordBytes, file => {
    if (missingField !== "reject") {
      return new SourceError({ file, operation: "options", cause: new TypeError("JSONL supports only missingField: reject") })
    }
    return jsonlParser(file, maxRecordBytes)
  })
}
