# Запись CSV и JSONL

**Кодировщик** превращает строки в байты. **Приёмник** передаёт их по назначению. Для клиента, готового читать по частям, подойдёт поток. Если читатели должны увидеть только готовый отчёт, предусмотрите публикацию целого файла.

**Кодирование и запись**. Сборка подготовила отчёт. Куда передать байты?

- Ответить клиенту → Поток. Отправляйте части по мере готовности. При поздней ошибке клиент мог уже получить часть ответа.
- Опубликовать файл → Запись через временный файл. Сначала допишите временный файл. Тогда читатель не откроет незаконченный отчёт под итоговым именем.

Подготовим вложение CSV и архив JSON Lines из одних и тех же строк. После [подготовки](/foldy/ru/docs/start.md) сохраните каждую программу в отдельном файле в корне проекта и запустите с помощью Bun.

## Передайте результат приёмнику Effect

```ts
import { Effect, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Destination } from "@foldy/io"

const list = Frame.fromRows([{ title: "Relay, Live", copies: 1 }])
const csv = Destination.csv({ name: "attachment", sink: Sink.collect<Uint8Array>() }, {
  schema: Schema.Struct({ title: Schema.String, copies: Schema.FiniteFromString }),
  columns: ["title", "copies"],
})
const attachment = list.pipe(
  Frame.run(csv),
  Effect.flatMap(chunks => Stream.fromIterable(chunks).pipe(Stream.decodeText(), Stream.mkString)),
)
console.log(await Effect.runPromise(attachment.pipe(Effect.provide(Frame.local))))
```

В результате две строки. Кодировщик превращает количество в текст и заключает название в кавычки из-за запятой.

```csv
title,copies
"Relay, Live",1
```

`Destination.csv` и `Destination.jsonl` создают обычные приёмники Effect. Если поток уже есть, используйте `Stream.run` напрямую. Здесь небольшой файл собирается в памяти. Для большого ответа передайте приёмник, который сразу отправляет порции байтов. Частичная запись и повторные попытки зависят от транспорта. [Из потока байтов в приёмник](/foldy/ru/docs/examples/io/bytes.md).

## Задайте формат

- Для CSV перечислите все имена **после кодирования** в порядке вывода. Они должны быть непустыми и уникальными. Схема должна превратить каждую ячейку в строку, включая выбранное обозначение пропуска. Заголовок записывается даже для пустого результата. [Разделители и кавычки](/foldy/ru/docs/csv.md).
- Для JSONL кодируйте каждую запись в объект. Массив вместо записи, `undefined`, `bigint` и неконечные числа требуют преобразования. `Schema.BigIntFromString` может записать большие целые строками.
- Оба формата используют UTF-8 и завершают записи символом LF. `maxRecordBytes` относится к чтению. При обратном чтении задайте достаточный предел.

Для числового поля с пропусками используйте [двусторонний кодек](/foldy/ru/docs/csv/#прочитайте-и-запишите-числа-с-пропусками). Он принимает два обозначения пропуска, сохраняет ноль и выдаёт пустую ячейку для `null`.

## Опубликуйте файл

У файла есть владелец, который отвечает за его создание и удаление. Программа создаёт временный архив, пробует записать его ещё раз и читает исходный файл. При закрытии области видимости временный каталог удаляется.

```ts
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const schema = Schema.Struct({ title: Schema.String, copies: Schema.Finite })
const list = Frame.fromRows([{ title: "Relay, Live", copies: 1 }])

const archive = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = join(yield* fs.makeTempDirectoryScoped(), "stock.jsonl")
  const write = list.pipe(Frame.run(Destination.jsonl(path, { schema })))
  yield* write
  const second = yield* write.pipe(
    Effect.as("created"),
    Effect.catchTag("TargetExists", () => Effect.succeed("already exists")),
  )
  const rows = yield* Frame.collect(Source.jsonl(path, { schema }))
  return { second, rows }
})
const services = Layer.merge(Frame.local, NodeFiles.layer)
const result = await Effect.runPromise(archive.pipe(Effect.scoped, Effect.provide(services)))
console.log(JSON.stringify(result))
```

```json
{"second":"already exists","rows":[{"title":"Relay, Live","copies":1}]}
```

В JSON поле `copies` осталось числом. Вторая попытка записи с настройками по умолчанию вернула `Frame.TargetExists`. Обработали только эту ошибку. Неожиданный сбой кодирования или файловой системы прервёт выполнение.

[convert.ts](/foldy/ru/docs/examples/io/convert.md) читает JSONL и записывает файл CSV. Замените приёмник байтов путём и подключите `Layer.merge(Frame.local, NodeFiles.layer)` по [руководству о слоях](/foldy/ru/docs/layers.md). Если программа только пишет файл, достаточно `NodeFiles.layerWriter`. Родительский каталог должен существовать.

`FileWriter.layer` готовит файл во временном каталоге рядом с назначением. На POSIX права ограничены `0600` с учётом umask. Завершающая операция зависит от режима.

| Режим | Публикация |
| --- | --- |
| `"create"` по умолчанию | Создание жёсткой ссылки. Занятый путь даёт `TargetExists`. Файловая система должна поддерживать жёсткие ссылки. |
| `"replace"` | Готовый файл переименовывается поверх прежнего. |

До публикации ошибка кодирования или записи оставляет старый файл на месте. Завершающая операция непрерываема. При отмене во время неё или последующей ошибке очистки новый файл уже может быть виден. Гарантия охватывает один локальный путь.

## Обработайте сбои и подключите свой транспорт

`RecordError` указывает логическую запись с учётом заголовка CSV. `schema` означает ошибку кодирования, `shape` — несоответствие формату. В `WriteError.operation` указан этап `stage`, `write`, `publish` или `cleanup`. Неверные параметры дают `InvalidPlan`.

Для готового потока байтов есть `FileWriter.sink({ path, mode: "create" })`. Соберите `FileWriter.layer` из собственных `FileSystem.FileSystem` и `Path.Path` или реализуйте `FileWriterService.publish`.

Для [нативной выгрузки в Parquet](/foldy/ru/docs/parquet.md) примените `Frame.write(plan, Parquet.target(path))` к совместимому плану, например на основе `Parquet.scan`. Передать CSV напрямую в такой приёмник нельзя. Локальный исполнитель не записывает Parquet, а исполнитель Polars не читает `Source.csv`.

[Разобрать ошибку кодирования или публикации](/foldy/ru/docs/troubleshooting/#RecordError.schema)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Destination.csv`](/foldy/ru/docs/reference/io/Destination.csv.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Destination.jsonl`](/foldy/ru/docs/reference/io/Destination.jsonl.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`NodeFiles.layer`](/foldy/ru/docs/reference/io/node/NodeFiles.layer.md)
