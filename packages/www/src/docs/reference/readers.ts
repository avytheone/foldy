import { t } from "../ideas.ts"
import { describe } from "./concise.ts"
import { example } from "./program.ts"

const input = t("A string denotes a local path. Provide `NodeFiles.layerFileSystem` on Bun or Node.js. For `ByteSource`, the caller owns the stream’s resources. Its errors and services pass through. Both forms also need the schema’s decoding services and a stream-capable executor such as `Frame.local`.",
  "Строка обозначает локальный путь. В Bun или Node.js предоставьте `NodeFiles.layerFileSystem`. Для `ByteSource` ресурсами потока управляет вызывающая сторона. Ошибки и сервисы потока сохраняются. В обоих случаях нужны сервисы декодера и исполнитель с поддержкой потоков, например `Frame.local`.")
const failures = t("Options are checked when the stream is opened. Invalid options, path and file-read errors produce `SourceError`. A malformed record or a decoder failure produces `RecordError`. Parsing stops at the failure. A successful preview may leave later records unchecked, even in the same byte chunk.",
  "Параметры проверяются при открытии потока. Неверные параметры, путь и ошибки чтения файла дают `SourceError`. Повреждённая запись или отказ декодера дают `RecordError`. Обработка останавливается на ошибке. Успешный просмотр может оставить следующие записи непроверенными даже в той же порции байтов.")
const csv = t("A header is required. `header` defaults to true and has no other supported value. Names must be unique and nonempty. `delimiter` defaults to comma. Use a single printable ASCII character other than a double quote, or a tab. Each record must have the header width.",
  "Заголовок обязателен. Единственное допустимое значение `header` — `true`, оно же принято по умолчанию. Имена непустые и уникальные. По умолчанию `delimiter` — запятая. Допустим один печатный символ ASCII, кроме двойной кавычки, или табуляция. Число полей должно совпадать с заголовком.")
const bytes = t("`maxRecordBytes` must be a positive safe integer. The default is 1 MiB per logical record, including the header. Quotes and embedded line breaks count. The initial BOM and terminating LF are excluded. The CR before LF counts.",
  "Параметр `maxRecordBytes` принимает положительное целое в безопасном диапазоне. По умолчанию на логическую запись, включая заголовок, отводится 1 МиБ. Кавычки и внутренние переводы строк учитываются. Начальная метка BOM и завершающий LF не учитываются. CR перед LF входит в размер.")
const jsonl = t("`missingField` defaults to `\"reject\"`, the only accepted policy. The decoder decides which properties are optional. Absent properties are never automatically filled with null. A positive safe `maxRecordBytes` limits each line to 1 MiB by default, including CR but excluding LF.",
  "Единственное правило `missingField` — `\"reject\"`, оно действует по умолчанию. Необязательные свойства определяет декодер. Автоматической подстановки `null` вместо отсутствующего поля нет. Положительное безопасное целое `maxRecordBytes` ограничивает строку по умолчанию одним МиБ с учётом CR и без LF.")

export const readers = {
  Source: describe("io", "Source.csv Source.jsonl ByteSource Parquet.scan",
    "Construct a lazy frame from delimited text or JSON Lines. Choose the decoder at the input boundary.",
    "Строит ленивый фрейм из текста с разделителями или JSON Lines. Декодер задаётся на границе входа.", { notes: [input] }),
  "Source.csv": describe("csv", "CsvOptions ByteSource Source.jsonl RecordError Destination.csv NodeFiles.layerFileSystem",
    "Parse UTF-8 CSV and decode each data record into a typed row. Supply one row schema. Cells reach the decoder as strings.",
    "Читает CSV в UTF-8 и декодирует каждую запись данных в типизированную строку. Нужна схема одной строки. Ячейки поступают в декодер как текст.", {
      forms: 'Source.csv("data.csv", { schema: Row })\nSource.csv({ name, bytes }, { schema: Row, delimiter: ";" })',
      keywords: "read parse import csv header delimiter column validation прочитать чтение импорт разделитель заголовок",
      notes: [csv,
        t('For an empty cell and the text `null` to mean the same thing, normalize the empty cell to the JSON text `null` with `Schema.Literal("").transform("null")`. Decode the normalized value with `Schema.fromJsonString(Schema.NullOr(Schema.Finite))`. The CSV guide includes the complete codec for reading and writing.',
          'Если пустая ячейка и слово `null` обозначают один пропуск, преобразуйте пустую строку в текст JSON `null` через `Schema.Literal("").transform("null")`. Затем декодируйте строку через `Schema.fromJsonString(Schema.NullOr(Schema.Finite))`. В руководстве по CSV есть полный кодек для чтения и записи.'),
        t("Quoted cells may include delimiters and newlines. Escape a quote by doubling it. Empty cells remain empty strings. The example rejects a blank. With this workspace’s `Schema.FiniteFromString`, a blank would become zero. An empty file, a BOM alone or a valid header alone yields no rows.",
          "Внутри кавычек допустимы разделители и переводы строк. Удваивайте кавычку для экранирования. Пустая ячейка остаётся пустой строкой. В примере пустая ячейка даст ошибку. В текущей версии Effect декодер `Schema.FiniteFromString` превратил бы её в ноль. Пустой файл, одна метка BOM или один корректный заголовок дают ноль строк."), bytes, input, failures],
    }),
  CsvOptions: describe("csv", "Source.csv CsvDestinationOptions",
    "Input settings for one CSV source. The required row decoder fixes the decoded row type `A` and its context `R`.",
    "Параметры одного источника CSV. Обязательный декодер строки задаёт тип результата `A` и контекст `R`.", { notes: [csv, bytes] }),
  "Source.jsonl": describe("io", "JsonlOptions Source.csv ByteSource RecordError Destination.jsonl",
    "Read one UTF-8 JSON object per line. Supply a decoder for a single object. Each execution opens the source again.",
    "Читает по одному объекту JSON в UTF-8 на строку. Передайте декодер отдельного объекта. При каждом выполнении источник открывается заново.", {
      forms: 'Source.jsonl("events.jsonl", { schema: Event })\nSource.jsonl({ name, bytes }, { schema: Event })',
      keywords: "NDJSON JSON lines read parse поток чтение записи объекты",
      notes: [t("Use LF or CRLF. A final newline is optional. Empty input yields no rows. Blank lines, comments and a leading BOM fail parsing. Arrays, scalars and null at the top level fail the shape check. A property can be null if its schema permits it.",
        "Используйте LF или CRLF. Завершающий перевод строки необязателен. Пустой вход даёт ноль строк. Пустая строка, комментарий или начальная BOM приводят к ошибке разбора. Массив, скаляр и `null` на верхнем уровне не проходят проверку формы. Свойство может быть `null`, если это разрешено схемой."), jsonl, input, failures],
    }),
  JsonlOptions: describe("io", "Source.jsonl RecordError",
    "Row decoder, missing-field policy and byte limit for JSON Lines.", "Декодер строки, правило для отсутствующих полей и предел байтов в JSON Lines.", { notes: [jsonl] }),
  ByteSource: describe("csv", "Source.csv Source.jsonl ByteDestination",
    "A named Effect stream of byte chunks. Use it for uploads, in-memory tests and transports that already supply a stream.",
    "Именованный поток порций байтов Effect. Подходит для загрузок, тестов в памяти и транспорта, уже выдающего поток.", {
      notes: [t("Use a nonempty diagnostic name. It can be a URI. The parser can handle a record split across chunks and several records per chunk. Only the complete byte sequence needs to be valid UTF-8. Stream failures `E` and requirements `R` survive without adding a file system.",
        "Нужно непустое диагностическое имя. Допустим URI. Запись может быть разбита на порции, а порция — содержать несколько записей. Корректность UTF-8 требуется для полной последовательности байтов. Ошибки `E` и сервисы `R` потока сохраняются без добавления файловой системы.")],
    }),
  isLocalFilePath: describe("io", "Source.csv FileTarget Parquet.scan",
    "Test path syntax synchronously. A valid path is a nonempty well-formed string without NUL or a leading URI scheme followed by `://`.",
    "Синхронно проверяет синтаксис пути. Подходит непустая корректная строка без NUL и начальной схемы URI с `://`.", {
      forms: 'isLocalFilePath("orders.csv")',
      notes: [t("This boolean says nothing about existence, access, normalization or whether the path stays under a particular directory. The operation reads no files.",
        "Результат не подтверждает существование, доступность, нормализацию или нахождение пути внутри определённой папки. Файлы не читаются.")],
    }),
  RecordAddress: describe("csv", "RecordError Source.csv Destination.csv",
    "The source or destination name and a one-based logical record number. CSV counts the header as record one. The optional `line` is the starting physical line for CSV input.",
    "Имя источника или приёмника и номер логической записи с единицы. В CSV запись номер один — заголовок. Необязательное поле `line` указывает начальную физическую строку при чтении CSV.", {
      notes: [t("A quoted newline can make `record` and `line` differ. JSON Lines and encoded output can omit `line`. Use the record number when it is absent.",
        "Перевод строки в кавычках может развести номера `record` и `line`. Для JSON Lines и записи на выходе `line` может отсутствовать. Тогда ориентируйтесь на номер записи.")],
    }),
  RecordError: describe("csv", "RecordAddress SourceError WriteError",
    "A single input or output record failed. Inspect `address` and `reason` first. The original `cause` may contain record data.",
    "Ошибка отдельной входной или выходной записи. Сначала проверьте `address` и `reason`. Исходная причина `cause` может содержать данные записи.", {
      keywords: "encoding syntax shape schema size maxRecordBytes CSV error CSV line неверная запись кодировка причина строка",
      notes: [t("`encoding` indicates invalid UTF-8. `syntax` means the text cannot be parsed. `shape` includes a wrong CSV width or a non-object JSON value. `schema` points to decoding or encoding, and `size` to the byte limit. A failed read cannot resume at the next record.",
        "Причина `encoding` означает неверный UTF-8, `syntax` — ошибку разбора текста. Причина `shape` встречается при неверной ширине CSV или значении JSON вместо объекта. При `schema` проверьте декодирование или кодирование, при `size` — предел байтов. После ошибки продолжить с соседней записи нельзя.")],
    }),
  SourceError: describe("io", "RecordError Source.csv Source.jsonl",
    "An option or file access failure. Match on `operation` and inspect `file` and the underlying `cause`.",
    "Ошибка параметров или доступа к файлу. Проверьте `operation`, `file` и исходную причину `cause`.", {
      notes: [t("Check `options` for the path, delimiter and byte limit. Check `open` and `read` for file access. The type also admits `close`. A file finalizer defect can escape the typed channel. A caller-owned byte stream preserves its own errors.",
        "При `options` проверьте путь, разделитель и лимит байтов. При `open` и `read` — доступ к файлу. Тип также допускает `close`. Сбой финализатора файла может выйти за пределы типизированного канала. У собственного потока байтов остаются свои ошибки.")],
    }),
}

export const readerPrograms = [
  example("Source.csv Source CsvOptions ByteSource", `import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type ByteSource, type CsvOptions } from "@foldy/io"

const input: ByteSource = {
  name: "stock.csv",
  bytes: Stream.make("title,n\\nA,2\\n").pipe(Stream.encodeText),
}
const Row = Schema.Struct({ title: Schema.String, n: Schema.fromJsonString(Schema.Finite) })
const options: CsvOptions<typeof Row.Type> = { schema: Row }
const data = Source.csv(input, options)
const read = Frame.collect(data).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`, [{ title: "A", n: 2 }]),
  example("Source.jsonl JsonlOptions", `import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type JsonlOptions } from "@foldy/io"

const bytes = Stream.make('{"n":1}\\n{"n":2}').pipe(Stream.encodeText)
const options: JsonlOptions<{ n: number }> = {
  schema: Schema.Struct({ n: Schema.Number }),
  missingField: "reject",
}
const data = Source.jsonl({ name: "events", bytes }, options)
const read = Frame.collect(data).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`, [{ n: 1 }, { n: 2 }]),
  example("isLocalFilePath", `import { isLocalFilePath } from "@foldy/io"

const paths = ["rows.csv", "https://example.org/rows.csv", ""]
console.log(JSON.stringify(paths.map(isLocalFilePath)))`, [true, false, false]),
  example("RecordError RecordAddress", `import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type RecordError, type RecordAddress } from "@foldy/io"

const bytes = Stream.make("n\\nbad\\n").pipe(Stream.encodeText)
const data = Source.csv({ name: "rows.csv", bytes }, {
  schema: Schema.Struct({ n: Schema.fromJsonString(Schema.Finite) }),
})
const read = Frame.collect(data).pipe(
  Effect.catchTag("RecordError", (error: RecordError) => {
    const at: RecordAddress = error.address
    return Effect.succeed({ reason: error.reason, record: at.record, line: at.line })
  }),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))`, { reason: "schema", record: 2, line: 2 }),
  example("SourceError", `import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type SourceError } from "@foldy/io"

const data = Source.jsonl({ name: "rows", bytes: Stream.empty }, {
  schema: Schema.Struct({ n: Schema.Number }), maxRecordBytes: 0,
})
const read = Frame.collect(data).pipe(
  Effect.catchTag("SourceError", (e: SourceError) => Effect.succeed(e.operation)),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))`, "options"),
]
