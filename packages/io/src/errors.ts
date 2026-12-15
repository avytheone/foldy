import { Data } from "effect"

/** One-based logical record number; CSV counts its header as record 1. JSONL records are physical lines. */
export interface RecordAddress {
  readonly file: string
  readonly record: number
  /** Starting physical line (CSV); quoted fields may contain several lines. */
  readonly line?: number
}

export class SourceError extends Data.TaggedError("SourceError")<{
  readonly file: string
  readonly operation: "options" | "open" | "read" | "close"
  readonly cause: unknown
}> {
  override get message() {
    return this.operation === "options" ? `Invalid source options for ${JSON.stringify(this.file)}`
      : `Could not ${this.operation} source ${JSON.stringify(this.file)}`
  }
}

export class RecordError extends Data.TaggedError("RecordError")<{
  readonly address: RecordAddress
  readonly reason: "encoding" | "syntax" | "shape" | "schema" | "size"
  readonly cause: unknown
}> {
  override get message() {
    return `Invalid ${this.reason} in record ${this.address.record} of ${JSON.stringify(this.address.file)}`
  }
}

export class WriteError extends Data.TaggedError("WriteError")<{
  readonly file: string
  readonly operation: "stage" | "write" | "publish" | "cleanup"
  readonly cause: unknown
}> {
  override get message() {
    return `Could not ${this.operation} output ${JSON.stringify(this.file)}`
  }
}
