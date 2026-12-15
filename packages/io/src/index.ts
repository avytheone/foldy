import { csv } from "./csv.ts"
import { jsonl } from "./jsonl.ts"

export { RecordError, SourceError, WriteError, type RecordAddress } from "./errors.ts"
export type { ByteSource } from "./file.ts"
export type { JsonlOptions } from "./jsonl.ts"
export type { CsvOptions } from "./csv.ts"
export { isFilePath as isLocalFilePath } from "./options.ts"
export { FileWriter, type FileError, type FileTarget, type FileWriterService, type StagedFile } from "./file-writer.ts"
export { Destination, type ByteDestination, type CsvDestinationOptions, type JsonlDestinationOptions } from "./destination.ts"

export const Source = {
  /** Read CSV from a path or named byte stream. Include a header and decode cells from strings. */
  csv,
  /** Read UTF-8 JSON Lines from a path or named byte stream. The schema decodes one object at a time. */
  jsonl,
} as const
