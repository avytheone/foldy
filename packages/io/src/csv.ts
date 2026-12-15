import type { Schema } from "effect"
import type { Frame } from "@foldy/frame"
import { type RecordError, SourceError } from "./errors.ts"
import { type ByteSource, DEFAULT_MAX_RECORD_BYTES, type Input, type InputError, type InputServices, readRecords } from "./file.ts"
import { csvParser } from "./csv-reader.ts"
import { isDelimiter } from "./options.ts"

export interface CsvOptions<A extends object, R = never> {
  /** CSV cells are strings: use explicit decoders such as Schema.FiniteFromString. */
  readonly schema: Schema.ConstraintDecoder<A, R>
  /** The first logical record supplies column names. Headerless CSV is not supported. */
  readonly header?: true
  /** Single printable ASCII character other than a quote, or tab. Default: comma. */
  readonly delimiter?: string
  /** Raw bytes per logical record (header included), excluding terminating LF and initial BOM. Default: 1 MiB. */
  readonly maxRecordBytes?: number
}

/** A path requires FileSystem at read time. A byte stream retains its own E and R. */
export function csv<A extends object, R, I extends Input = string>(input: I, options: CsvOptions<A, R>):
  Frame<A, InputError<I> | SourceError | RecordError, R | InputServices<I>>
export function csv<A extends object, R, E, SR>(input: string | ByteSource<E, SR>, options: CsvOptions<A, R>) {
  const { schema, header = true, delimiter = ",", maxRecordBytes = DEFAULT_MAX_RECORD_BYTES } = options
  return readRecords(input, schema, maxRecordBytes, file => {
    if (header !== true || !isDelimiter(delimiter)) {
      return new SourceError({ file, operation: "options",
        cause: new TypeError("CSV requires header: true and a single printable ASCII delimiter (except quotes), or tab"),
      })
    }
    return csvParser(file, maxRecordBytes, delimiter)
  })
}
