import { expect, it } from "vitest"
import { CsvParser } from "../src/csv-parser.ts"

const escaped = (s: string) => '"' + s.replaceAll('"', '""') + '"'
const rows = [["id", "note", "n"], ["a,🚌", 'said "yes"', "001"], ["Café", "one\r\ntwo\nthree", ""], ["B", "", "9"]]

it("parses BOM, Unicode, quotes, CRLF and delimiters across arbitrary byte chunk boundaries", () => {
  for (const width of [1, 2, 3, 4, 7, 64, 65536]) {
    for (const ending of ["", "\r\n"]) {
      const bytes = Buffer.from('\uFEFF' + rows.map(row => row.map(escaped).join(",")).join("\r\n") + ending)
      const parser = new CsvParser("sample.csv", 44, 1024)
      const result = []
      for (let i = 0; i < bytes.length; i += width) result.push(...parser.push(bytes.subarray(i, i + width)))
      result.push(...parser.finish())
      expect(result.map(row => row.fields)).toEqual(rows)
      expect(result.map(row => row.address)).toEqual([
        { file: "sample.csv", record: 1, line: 1 }, { file: "sample.csv", record: 2, line: 2 },
        { file: "sample.csv", record: 3, line: 3 }, { file: "sample.csv", record: 4, line: 6 },
      ])
    }
  }
})

it("buffers only the requested CSV prefix within a supplied chunk", () => {
  const parser = new CsvParser("sample.csv", 44, 20)
  const records = parser.push(Buffer.from('a,b\nc,d\n"bad"tail'))
  expect(records.next().value?.fields).toEqual(["a", "b"])
  expect(records.next().value?.fields).toEqual(["c", "d"])
  expect(() => records.next()).toThrow(/syntax/)
})

it("handles long fields and several records per byte chunk", () => {
  const values = Array.from({ length: 100 }, (_, i) => [String(i), 'x'.repeat(i * 100) + '🚌\n"ok"'])
  const bytes = Buffer.from(values.map(row => row.map(escaped).join(",")).join("\n"))
  const parser = new CsvParser("sample.csv", 44, 20000)
  const result = []
  for (let i = 0; i < bytes.length; i += 65536) result.push(...parser.push(bytes.subarray(i, i + 65536)))
  result.push(...parser.finish())
  expect(result.map(row => row.fields)).toEqual(values)
})
