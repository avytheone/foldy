# Чтение CSV

Прочитаем остатки из файла, преобразуем текст в числа и оставим товары, которых меньше трёх. В названии одного товара есть запятая, а пустая ячейка с количеством означает, что пересчёта ещё не было.

**Разбор CSV**. В логе строка 17,"Paris, FR",200. Сколько в ней полей?

- Разделить по запятым → 4 части. Запятая внутри адреса сдвинула код ответа в четвёртый столбец.
- Учесть кавычки → 3 поля. Paris, FR остался одним полем. Код ответа пока остаётся текстом.

## Откройте файл

После [подготовки](/foldy/ru/docs/start.md) сохраните код в `read.ts` и выполните `bun read.ts`. Программа создаст временный каталог, запишет в него CSV и удалит каталог при выходе из области `Effect.scoped`.

```ts
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const Count = Schema.String.check(Schema.isPattern(/^\d+$/)).pipe(
  Schema.decodeTo(Schema.FiniteFromString),
)
const Stock = Schema.Struct({ title: Schema.String, copies: Count })

const read = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const path = join(yield* fs.makeTempDirectoryScoped(), "stock.csv")
  yield* fs.writeFileString(path, 'title,copies\n"Relay, Live",1\nDunes,6\n')

  const stock = Source.csv(path, { schema: Stock })
  return yield* stock.pipe(Frame.where($ => $.copies.lt(3)), Frame.collect)
})

const services = Layer.merge(NodeFiles.layerFileSystem, Frame.local)
const rows = await Effect.runPromise(read.pipe(Effect.scoped, Effect.provide(services)))
console.log(JSON.stringify(rows))
```

```json
[{"title":"Relay, Live","copies":1}]
```

Для своего файла замените три строки от `const fs` до `writeFileString` на `const path = "./stock.csv"`. Относительный путь отсчитывается от рабочего каталога. Для чтения с диска нужен `FileSystem`, его даёт `NodeFiles.layerFileSystem`. Для выполнения запроса нужен `Frame.Executor`, его даёт `Frame.local`.

Тип `Frame.Row<typeof stock>` совпадает с `typeof Stock.Type`. Кодек проверяет только цифры перед преобразованием в конечное число. Так пустая ячейка не попадёт в список как нулевой остаток. При ошибке открытия файла ждите `SourceError`, при ошибке в записи — `RecordError`. Эти ошибки сохраняются в типе результата `Frame.collect`.

## Преобразуйте ячейки через Schema

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"

const Count = Schema.String.check(Schema.isPattern(/^\d+$/)).pipe(
  Schema.decodeTo(Schema.FiniteFromString),
)
const Stock = Schema.Struct({ title: Schema.String, copies: Count })
const bytes = Stream.make('title,copies\n"Relay, Live",1\nDunes,6\n').pipe(Stream.encodeText)
const low = Source.csv({ name: "supplier", bytes }, { schema: Stock }).pipe(
  Frame.where($ => $.copies.lt(3)),
  Frame.collect,
)
console.table(await Effect.runPromise(low.pipe(Effect.provide(Frame.local))))
```

В результате одна строка. Запятая остаётся в названии, `copies` становится числом 1. Проверка цифр отклонит пустую ячейку или пробелы до преобразования. Для пропуска задайте в кодеке его текстовое представление. [Примените один фильтр к файлу и массиву](/foldy/ru/docs/examples/io/csv-report.md) или [соберите отчёт по двум CSV](/foldy/ru/docs/csv-report.md).

## Прочитайте и запишите числа с пропусками

Старая выгрузка оставляет ячейку с неизвестным временем пустой, новая пишет слово `null`. Примем оба варианта, а при записи приведём к одному формату. При кодировании пропуска важен порядок вариантов в объединении.

```ts
import { Effect, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"

const Milliseconds = Schema.Union([
  Schema.Literal("").transform("null"),
  Schema.String,
]).pipe(Schema.decodeTo(Schema.fromJsonString(Schema.NullOr(Schema.Finite))))
const Row = Schema.Struct({ service: Schema.String, ms: Milliseconds })
const bytes = Stream.make("service,ms\napi,0\nweb,\ncdn,null\n").pipe(Stream.encodeText)
const calls = Source.csv({ name: "input", bytes }, { schema: Row })
const out = Destination.csv({ name: "out", sink: Sink.collect<Uint8Array>() }, {
  schema: Row, columns: ["service", "ms"],
})
const run = Effect.gen(function* () {
  const rows = yield* Frame.collect(calls)
  const chunks = yield* Frame.run(Frame.fromRows(rows), out)
  const csv = yield* Stream.fromIterable(chunks).pipe(Stream.decodeText(), Stream.mkString)
  return { rows, csv }
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "rows":[{"service":"api","ms":0},{"service":"web","ms":null},{"service":"cdn","ms":null}],
  "csv":"service,ms\napi,0\nweb,\ncdn,\n"
}
```

Оба пропуска декодируются в `null`. Первый подходящий кодек записывает пустую ячейку. Ноль остаётся нулём. В этом примере числовой текст должен быть конечным числом в формате JSON. На значении `?` ошибка возникает в `Source.csv` с исходным адресом записи. Если в строке не хватает ячейки, проверка структуры завершится ошибкой ещё до вызова кодека.

Примените декодированный столбец в [групповой сводке](/foldy/ru/docs/group-report.md) и проверьте [знаменатель](/foldy/ru/docs/missing-values.md) перед [записью результата](/foldy/ru/docs/destinations.md).

## Проверьте заголовок и разделитель

- Первая запись — заголовок. Поддерживается только `header: true`. После снятия кавычек имена должны быть непустыми и уникальными. Пробелы сохраняются. Для переименования ключей есть `Schema.encodeKeys`.
- Выберите один печатный ASCII-символ, кроме `"`, или табуляцию. По умолчанию используется запятая. Для других файлов явно задайте, например, `delimiter: ";"` или `delimiter: "\t"`.
- Ширина каждой записи должна совпадать с заголовком. Пустые записи учитываются. Для трёх столбцов `,,` означает три пустые ячейки. Пустой файл, один BOM или один корректный заголовок дадут ноль строк. Схема проверяет обязательные поля при разборе данных.

## Найдите ошибочную запись

В начале UTF-8 допустим BOM. Записи оканчиваются LF или CRLF. Последний перевод строки необязателен. Внутри кавычек сохраняются разделители и переносы строк. Удвоенная кавычка означает одну. После закрывающей кавычки допустим только разделитель или конец записи. Одиночный CR снаружи даёт ошибку.

`RecordError.address.record` считает логические записи с единицы **вместе с заголовком**. `address.line` указывает начальную физическую строку. Если первая запись данных занимает три строки, следующая имеет номер 3 и начинается на строке 5. Неверная ширина даёт `reason: "shape"`, сломанные кавычки — `"syntax"`, ошибка схемы — `"schema"` с исходной причиной в `cause`.

## Проверьте адрес ошибки

Передадим те же байты, которые могло бы прислать приложение. Первая строка данных занимает две физические строки. Во второй записи данных значение `bad` не удаётся прочитать как число.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"

const bytes = Stream.make('n,comment\n1,"two\nlines"\nbad,end\n').pipe(Stream.encodeText)
const data = Source.csv({ name: "upload", bytes }, {
  schema: Schema.Struct({ n: Schema.fromJsonString(Schema.Finite), comment: Schema.String }),
})
const result = Frame.collect(data).pipe(
  Effect.catchTag("RecordError", e => Effect.succeed([e.reason, e.address.record, e.address.line])),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(result)))
```

```json
["schema",3,4]
```

Обработчик получает ошибку всей операции чтения. Продолжить со следующей строки таким обработчиком нельзя. Для загрузки с разбором брака сначала прочитайте поля как строки, затем проверяйте их отдельно. Ошибки структуры самого CSV по-прежнему прерывают чтение.

## Задайте предел размера

`maxRecordBytes` по умолчанию равен 1 МиБ на логическую запись, включая заголовок. Считаются разделители, кавычки, внутренние переводы строк и CR перед завершающим LF. Сам LF и начальный BOM не считаются. Читатель хранит заголовок и текущую запись. Для ранней остановки, слоёв и ошибок действуют [правила JSON Lines](/foldy/ru/docs/io.md).

[Вывод CSV и JSONL](/foldy/ru/docs/destinations.md) · [Сравнение источников](/foldy/ru/docs/source-parity.md)

## API в коде

[`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/ru/docs/reference/frame/expr.lt.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`NodeFiles.layerFileSystem`](/foldy/ru/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md)
