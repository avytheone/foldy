# Чтение JSON Lines

В **JSON Lines** каждая строка содержит отдельное значение JSON. В журнале событий удобно читать по одному объекту и проверять его по **схеме** — правилам для полей и типов, которые ждёт программа. Так можно указать на конкретную ошибочную строку.

**JSON Lines и схема**. Лог обещает числовую длительность в миллисекундах. Обе строки содержат корректный JSON.

- Число → { "ms": 80 }. У значения после разбора уже есть ожидаемый тип.
- Строка → { "ms": "80" }. Строгая числовая схема отклонит строку. Если источник присылает текст, задайте преобразование явно.

Онлайн-касса присылает по JSON-объекту на строку. Первые две продажи записаны верно, в третьей потерялось количество. Кассиру нужно узнать, какую строку исправить.

## Декодируйте запись

Установите IO в [проект с ESM](/foldy/ru/docs/start.md). Сохраните программу как `feed.ts` и выполните `bun feed.ts`.

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/io@0.1.0
```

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

Результат — `{ line: 3, reason: "schema" }`. В [примере с файлом](/foldy/ru/docs/examples/io/jsonl-report.md) мы исправляем третью строку и заново считаем продажи. Получаем Orbit × 1 и Relay × 3.

Каждый запрошенный объект проходит схему строки **один раз**, до фильтрации и выбора столбцов. Отсутствие обязательного поля вызовет ошибку, даже если его нет в отчёте. `Schema.NullOr` допускает явный null, `Schema.optionalKey` — отсутствие свойства. Поддерживается только режим `missingField: "reject"`. Значения по умолчанию и лишние ключи определяются схемой.

## Прочитайте локальный файл

Передайте `Source.jsonl("sales.jsonl", { schema: Sale })`. В Node.js или Bun подключите `Layer.merge(Frame.local, NodeFiles.layerFileSystem)`. Импортируйте `NodeFiles` из `@foldy/io/node`. Для байтов приложения достаточно корневого модуля `@foldy/io`. Ошибки и зависимости потока сохраняются.

Каждый запуск заново открывает файл и читает порциями по 64 КиБ. Дескриптор закрывается при завершении, ошибке, ранней остановке и прерывании. Сбой финализатора становится дефектом. У параллельных запусков отдельные позиции чтения. Для одинаковых записей в двух отчётах используйте [снимок](/foldy/ru/docs/streams-and-snapshots.md).

## Проверьте выгрузку целиком

Прочитайте `Frame.stream(source)` до конца без ограничения, как в примере. `preview`, `limit` и `Stream.take` могут остановиться до повреждённой строки, даже если её байты уже в буфере. При нулевом лимите простой поток может вовсе не открыть файл. Подробнее о [результатах и ошибках](/foldy/ru/docs/large-inputs.md).

- Передавайте по объекту JSON на строку, UTF-8 без BOM, разделители LF или CRLF. Перевод строки в конце необязателен. Пустой файл даёт пустой фрейм. Пустые строки, комментарии, массивы, скаляры и повреждённый UTF-8 дают ошибку.
- `maxRecordBytes` по умолчанию равен 1 МиБ на строку. Считаются байты до LF, включая CR. Задайте положительное безопасное целое. В памяти также хранятся текст и декодированный объект.
- `JSON.parse` оставляет последнее значение повторного ключа и переводит числа в тип number. Храните большие идентификаторы строками. Для точных целых подойдёт `Schema.BigIntFromString`.

## Найдите причину ошибки

У `SourceError` есть `file`, `operation` и `cause` для неверных параметров, открытия или чтения. У `RecordError` есть `address.file` и номер строки `address.record` с единицы. В `reason` будет `encoding`, `syntax`, `shape`, `schema` или `size`. В причине могут оказаться данные записи. Не выводите их в общедоступный журнал. Ошибка останавливает чтение.

Этот формат и [CSV](/foldy/ru/docs/csv.md) дают потоки для `Frame.local`. Для выгрузки подключите [приёмник](/foldy/ru/docs/destinations.md). Для доверенного столбцового архива опишите [чтение Parquet](/foldy/ru/docs/parquet.md) и подключите совместимого исполнителя.

[Прочитать CSV](/foldy/ru/docs/csv.md) · [Записать архив JSONL](/foldy/ru/docs/destinations.md)

## API в коде

[`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`Frame.stream`](/foldy/ru/docs/reference/frame/Frame.stream.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
