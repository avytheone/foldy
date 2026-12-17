# Запись CSV и JSONL

Поставщику нужно вложение CSV. Магазину нужен архив JSON Lines. Возьмите общий запрос и выберите для каждого получателя кодировщик и место записи.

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

`Destination.csv` и `Destination.jsonl` создают обычные приёмники Effect. Если поток уже есть, используйте `Stream.run` напрямую. Здесь небольшой файл собирается в памяти. Для большого ответа передайте приёмник, который сразу отправляет порции байтов. Частичная запись и повторные попытки зависят от транспорта. [Из потока байтов в приёмник](../../examples/bytes.ts).

## Задайте формат

- Для CSV перечислите все имена **после кодирования** в порядке вывода. Они должны быть непустыми и уникальными. Схема должна превратить каждую ячейку в строку, включая выбранное обозначение пропуска. Заголовок записывается даже для пустого результата. [Разделители и кавычки](csv.md).
- Для JSONL кодируйте каждую запись в объект. Массив вместо записи, `undefined`, `bigint` и неконечные числа требуют преобразования. `Schema.BigIntFromString` может записать большие целые строками.
- Оба формата используют UTF-8 и завершают записи символом LF. `maxRecordBytes` относится к чтению. При обратном чтении задайте достаточный предел.

## Опубликуйте файл

[convert.ts](../../examples/convert.ts) читает JSONL и записывает файл CSV. Замените приёмник байтов путём и подключите `Layer.merge(Frame.local, NodeFiles.layer)` по [руководству о слоях](../../../frame/docs/ru/layers.md). Для одной записи достаточно `NodeFiles.layerWriter`. Родительский каталог должен существовать.

`FileWriter.layer` готовит файл во временном каталоге рядом с назначением. На POSIX права ограничены `0600` с учётом umask. Завершающая операция зависит от режима.

| Режим | Публикация |
| --- | --- |
| `"create"` по умолчанию | Создание жёсткой ссылки. Занятый путь даёт `TargetExists`. Файловая система должна поддерживать жёсткие ссылки. |
| `"replace"` | Готовый файл переименовывается поверх прежнего. |

До публикации ошибка кодирования или записи оставляет старый файл на месте. Завершающая операция непрерываема. При отмене во время неё или последующей ошибке очистки новый файл уже может быть виден. Гарантия охватывает один локальный путь.

## Обработайте сбои и подключите свой транспорт

`RecordError` указывает логическую запись с учётом заголовка CSV. `schema` означает ошибку кодирования, `shape` — несоответствие формату. В `WriteError.operation` указан этап `stage`, `write`, `publish` или `cleanup`. Неверные параметры дают `InvalidPlan`.

Для готового потока байтов есть `FileWriter.sink({ path, mode: "create" })`. Соберите `FileWriter.layer` из собственных `FileSystem.FileSystem` и `Path.Path` или реализуйте `FileWriterService.publish`. Для [нативной выгрузки в Parquet](parquet.md) используйте `Frame.write(plan, Parquet.target(path))` с совместимым исполнителем.
