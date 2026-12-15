import { RecordError, type RecordAddress } from "./errors.ts"

export interface CsvRecord {
  readonly address: RecordAddress
  readonly fields: ReadonlyArray<string>
}

type State = "start" | "plain" | "quoted" | "closed" | "cr"
const BOM = [0xef, 0xbb, 0xbf]

/** Strict CSV scanner. State survives byte chunks; no work past a yielded record. */
export class CsvParser {
  private state: State = "start"
  private buffer: Uint8Array
  private length = 0
  private fieldStart = 0
  private fields: string[] = []
  private record = 1
  private line = 1
  private startLine = 1
  private prefix: number[] = []
  private started = false
  private readonly decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true })

  private readonly file: string
  private readonly delimiter: number
  private readonly maxBytes: number

  constructor(file: string, delimiter: number, maxBytes: number) {
    this.file = file
    this.delimiter = delimiter
    this.maxBytes = maxBytes
    this.buffer = new Uint8Array(Math.min(1024, maxBytes))
  }

  private address(): RecordAddress { return { file: this.file, record: this.record, line: this.startLine } }

  private syntax(message: string): never {
    throw new RecordError({ address: this.address(), reason: "syntax", cause: new SyntaxError(message) })
  }

  private field(end: number) {
    let text: string
    try { text = this.decoder.decode(this.buffer.subarray(this.fieldStart, end)) } catch (cause) {
      throw new RecordError({ address: this.address(), reason: "encoding", cause })
    }
    this.fields.push(text.startsWith('"') ? text.slice(1, -1).replaceAll('""', '"') : text)
  }

  private emit(): CsvRecord {
    const result = { address: this.address(), fields: this.fields }
    this.fields = []
    this.length = this.fieldStart = 0
    this.state = "start"
    this.record++
    return result
  }

  private byte(value: number): CsvRecord | undefined {
    if (this.state === "cr" && value !== 0x0a) this.syntax("Expected LF after CR outside a quoted field")
    if (value === 0x0a && this.state !== "quoted") {
      this.field(this.state === "cr" ? this.length - 1 : this.length)
      const record = this.emit()
      this.startLine = ++this.line
      return record
    }
    if (this.length === this.maxBytes) {
      throw new RecordError({ address: this.address(), reason: "size", cause: new RangeError(`Record exceeds ${this.maxBytes} bytes`) })
    }
    if (this.state === "quoted") {
      if (value === 0x22) this.state = "closed"
    } else if (value === this.delimiter) {
      this.field(this.length)
      this.fieldStart = this.length + 1
      this.state = "start"
    } else if (value === 0x0d) {
      this.state = "cr"
    } else if (value === 0x22) {
      if (this.state === "plain") this.syntax("Unexpected quote in an unquoted field")
      this.state = "quoted" // At start, or the second quote of an escaped pair.
    } else {
      if (this.state === "closed") this.syntax("Expected a delimiter or record end after a closing quote")
      this.state = "plain"
    }
    if (this.length === this.buffer.length) {
      const grown = new Uint8Array(Math.min(this.maxBytes, this.buffer.length * 2))
      grown.set(this.buffer.subarray(0, this.length))
      this.buffer = grown
    }
    this.buffer[this.length++] = value
    if (value === 0x0a) this.line++ // Newline inside a quoted field.
    return undefined
  }

  *push(chunk: Uint8Array): Generator<CsvRecord> {
    for (const value of chunk) {
      if (!this.started) {
        this.prefix.push(value)
        if (value === BOM[this.prefix.length - 1]) {
          if (this.prefix.length < BOM.length) continue
          this.started = true
          this.prefix = [] // Optional UTF-8 BOM, only at the beginning of the file.
          continue
        }
        this.started = true
        for (const byte of this.prefix) {
          const record = this.byte(byte)
          if (record) yield record
        }
        this.prefix = []
      } else {
        const record = this.byte(value)
        if (record) yield record
      }
    }
  }

  *finish(): Generator<CsvRecord> {
    for (const byte of this.prefix) this.byte(byte)
    this.prefix = []
    if (this.state === "quoted") this.syntax("Unterminated quoted field")
    if (this.state === "cr") this.syntax("Expected LF after CR outside a quoted field")
    if (this.length > 0) {
      this.field(this.length)
      yield this.emit()
    }
  }
}
