# Чтение JSON Lines

Онлайн-касса присылает по JSON-объекту на строку. Первые две продажи записаны верно, в третьей потерялось количество. Кассиру нужно узнать, какую строку исправить.

## Декодируйте запись

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"

const Sale = Schema.Struct({ title: Schema.String, units: Schema.Finite })
const bytes = Stream.make(
  '{"title":"Relay","units":2}\n',
  '{"title":"Orbit","units":1}\n',
  '{"title":"Relay"}\n',
).pipe(Stream.encodeText)

const check = Source.jsonl({ name: "online", bytes }, { schema: Sale }).pipe(
  Frame.stream,
  Stream.runDrain,
  Effect.catchTag("RecordError", error => Effect.succeed({
    line: error.address.record, reason: error.reason,
  })),
)
console.log(await Effect.runPromise(check.pipe(Effect.provide(Frame.local))))
```

Результат — `{ line: 3, reason: "schema" }`. В [примере с файлом](../../examples/jsonl-report.ts) мы исправляем третью строку и заново считаем продажи. Получаем Orbit × 1 и Relay × 3.

Каждый запрошенный объект проходит схему строки **один раз**, до фильтрации и выбора столбцов. Отсутствие обязательного поля вызовет ошибку, даже если его нет в отчёте. `Schema.NullOr` допускает явный null, `Schema.optionalKey` — отсутствие свойства. Поддерживается только режим `missingField: "reject"`. Значения по умолчанию и лишние ключи определяются схемой.

## Прочитайте локальный файл

Передайте `Source.jsonl("sales.jsonl", { schema: Sale })`. В Node.js или Bun подключите `Layer.merge(Frame.local, NodeFiles.layerFileSystem)`. Импортируйте `NodeFiles` из `@foldy/io/node`. Для байтов приложения достаточно корневого модуля `@foldy/io`. Ошибки и зависимости потока сохраняются.

Каждый запуск заново открывает файл и читает порциями по 64 КиБ. Дескриптор закрывается при завершении, ошибке, ранней остановке и прерывании. Сбой финализатора становится дефектом. У параллельных запусков отдельные позиции чтения. Для одинаковых записей в двух отчётах используйте [снимок](../../../frame/docs/ru/execution.md).

## Проверьте выгрузку целиком

Прочитайте `Frame.stream(source)` до конца без ограничения, как в примере. `preview`, `limit` и `Stream.take` могут остановиться до повреждённой строки, даже если её байты уже в буфере. При нулевом лимите простой поток может вовсе не открыть файл. Подробнее о [результатах и ошибках](../../../frame/docs/ru/results.md).

- Передавайте по объекту JSON на строку, UTF-8 без BOM, разделители LF или CRLF. Перевод строки в конце необязателен. Пустой файл даёт пустой фрейм. Пустые строки, комментарии, массивы, скаляры и повреждённый UTF-8 дают ошибку.
- `maxRecordBytes` по умолчанию равен 1 МиБ на строку. Считаются байты до LF, включая CR. Задайте положительное безопасное целое. В памяти также хранятся текст и декодированный объект.
- `JSON.parse` оставляет последнее значение повторного ключа и переводит числа в тип number. Храните большие идентификаторы строками. Для точных целых подойдёт `Schema.BigIntFromString`.

## Найдите причину ошибки

У `SourceError` есть `file`, `operation` и `cause` для неверных параметров, открытия или чтения. У `RecordError` есть `address.file` и номер строки `address.record` с единицы. В `reason` будет `encoding`, `syntax`, `shape`, `schema` или `size`. В причине могут оказаться данные записи. Не выводите их в общедоступный журнал. Ошибка останавливает чтение.

Этот формат и [CSV](csv.md) дают потоки для `Frame.local`. Для выгрузки подключите [приёмник](destinations.md). Для доверенного столбцового архива опишите [чтение Parquet](parquet.md) и подключите совместимого исполнителя.
