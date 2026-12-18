// The common row is the decoded input of the report in source-parity.ts.
// The executor is supplied to the read, separately from this frame.
import type { Frame } from "@foldy/frame"
import type { assessShop } from "../../../../stats/examples/source-parity.ts"

type Row = Frame.Row<Parameters<typeof assessShop>[0]>
type Label<T> = [T] extends [string] ? "string" : [T] extends [number | null] ?
  null extends T ? "number | null" : "number" : never

export const columns = {
  shop: "string", week: "string", day: "string", units: "number | null",
} satisfies { [K in keyof Row]: Label<Row[K]> }

const t = (en: string, ru: string) => ({ en, ru })

const trusted = "Frame<Row, never, never>"
const decoded = "Frame<Row, SourceError | RecordError, FileSystem.FileSystem>"

export const inputs = [
  {
    key: "rows", frameType: trusted, label: t("Rows", "Массив"), method: "Frame.fromRows", executor: "Frame.local",
    text: t("Use typed objects in a test. With no schema, the source trusts those objects. It adds no decoding errors or service requirements.",
      "В тесте передайте массив объектов. Без схемы Foldy доверяет их типу. Такой источник не добавляет ошибок декодирования и не требует сервисов."),
    guide: t("Build a query", "Собрать запрос"), path: "thinking-in-frames",
  },
  {
    key: "csv", frameType: decoded, label: t("CSV", "CSV"), method: "Source.csv", executor: "Frame.local",
    text: t("The file reader needs a file system. Effect Schema turns text into a number or null. A bad cell gives a RecordError with the source and record number.",
      "Передайте сервис файловой системы. Здесь Effect Schema читает из ячейки число или null. Если значение не подходит, RecordError укажет источник и номер записи."),
    guide: t("Read CSV", "Прочитать CSV"), path: "csv",
  },
  {
    key: "jsonl", frameType: decoded, label: t("JSON Lines", "JSON Lines"), method: "Source.jsonl", executor: "Frame.local",
    text: t("Read one JSON value per line. The file reader needs a file system. The schema accepts numeric counts and null. A quoted number fails this check.",
      "Сервис файловой системы читает файл, в каждой строке которого одно значение JSON. В поле units схема принимает числа и null. Число в кавычках проверку не пройдёт."),
    guide: t("Validate JSON Lines", "Проверить JSON Lines"), path: "io",
  },
  {
    key: "parquet", frameType: trusted, label: t("Parquet", "Parquet"), method: "Parquet.scan", executor: "Polars.layerReadOnly",
    text: t("Check column types and nulls before declaring the scan. Both never arguments describe the source. Polars can still fail when it opens the file or executes the plan.",
      "Сверьте типы и пропуски перед чтением. Оба параметра never относятся только к источнику. У самого Polars возможны ошибки открытия файла и выполнения плана."),
    guide: t("Query Parquet", "Работа с Parquet"), path: "polars",
  },
] as const
