import { CsvParser, type CsvRecord } from "./csv-parser.ts"
import { RecordError } from "./errors.ts"
import type { RecordParser } from "./file.ts"

export function csvParser(file: string, maxBytes: number, delimiter: string): RecordParser {
  const parser = new CsvParser(file, delimiter.charCodeAt(0), maxBytes)
  let names: ReadonlyArray<string> | undefined
  function* rows(records: Generator<CsvRecord>) {
    for (const { address, fields } of records) {
      if (names === undefined) {
        if (fields.some(name => name.length === 0) || new Set(fields).size !== fields.length) {
          throw new RecordError({ address, reason: "shape", cause: new TypeError("CSV headers must be unique non-empty names") })
        }
        names = fields
        continue
      }
      if (fields.length !== names.length) {
        throw new RecordError({ address, reason: "shape", cause: new TypeError(`Expected ${names.length} CSV fields, got ${fields.length}`) })
      }
      // fromEntries creates own properties even for __proto__ and constructor.
      yield { address, value: Object.fromEntries(names.map((name, i) => [name, fields[i]!])) }
    }
  }
  return {
    push: chunk => rows(parser.push(chunk)),
    finish: () => rows(parser.finish()),
  }
}
