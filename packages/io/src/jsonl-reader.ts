import { RecordError, type RecordAddress } from "./errors.ts"
import type { RecordParser } from "./file.ts"

function parse(bytes: Uint8Array, address: RecordAddress) {
  let text: string
  try {
    // Reject malformed UTF-8 and preserve a leading BOM for JSON.parse.
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes)
  } catch (cause) {
    throw new RecordError({ address, reason: "encoding", cause })
  }
  let value: unknown
  try { value = JSON.parse(text) } catch (cause) {
    throw new RecordError({ address, reason: "syntax", cause })
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RecordError({ address, reason: "shape", cause: new TypeError("A JSONL frame record must be an object") })
  }
  return { address, value }
}

export function jsonlParser(file: string, maxBytes: number): RecordParser {
  let record = 1
  let buffer = new Uint8Array(0)
  let length = 0

  function append(part: Uint8Array) {
    const size = length + part.length
    if (size > maxBytes) {
      throw new RecordError({
        address: { file, record }, reason: "size", cause: new RangeError(`Record exceeds ${maxBytes} bytes`),
      })
    }
    if (size > buffer.length) {
      const next = new Uint8Array(Math.min(maxBytes, Math.max(size, buffer.length * 2)))
      next.set(buffer.subarray(0, length))
      buffer = next
    }
    buffer.set(part, length)
    length = size
  }

  return {
    *push(chunk) {
      let start = 0
      while (start < chunk.length) {
        const end = chunk.indexOf(0x0a, start)
        if (end === -1) {
          // The next chunk may reuse the same buffer.
          append(chunk.subarray(start))
          return
        }
        const part = chunk.subarray(start, end)
        if (length === 0 && part.length <= maxBytes) {
          yield parse(part, { file, record })
        } else {
          append(part)
          yield parse(buffer.subarray(0, length), { file, record })
          length = 0
        }
        record++
        start = end + 1
      }
    },
    *finish() {
      if (length > 0) yield parse(buffer.subarray(0, length), { file, record })
    },
  }
}
