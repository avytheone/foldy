# Сравнить два снимка

Вчерашняя и сегодняшняя таблицы лимитов приходят с разным порядком строк. Подготовим журнал изменений для оператора. После [настройки](/foldy/ru/docs/start.md) сохраните файл `changes.ts` и выполните `bun changes.ts`.

## Отделите ключ от содержимого

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const before = Frame.fromRows([
  { id: 1, limit: 50 }, { id: 2, limit: 80 }, { id: 3, limit: 30 },
])
const after = Frame.fromRows([
  { id: 3, limit: 30 }, { id: 1, limit: 75 }, { id: 4, limit: 40 },
])
const changes = Frame.diff(before, after, {
  key: ["id"], compare: ["limit"],
})
const read = Frame.collect(changes).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
const log = rows.map(row => ({
  id: row.key.id,
  change: row.kind,
  from: row.before?.limit ?? null,
  to: row.after?.limit ?? null,
}))
console.log(JSON.stringify(log.sort((a, b) => a.id - b.id)))
```

```json
[
  {"id":1,"change":"changed","from":50,"to":75},
  {"id":2,"change":"removed","from":80,"to":null},
  {"id":4,"change":"added","from":null,"to":40}
]
```

Строка 3 переместилась, её лимит остался прежним. У строки 1 изменился лимит. Если включить `limit` в `key`, такое изменение распадётся на удаление и добавление. Для проверки одного только состава таблицы задайте `compare: []`.

В `Frame.DiffRow` попадают лишь выбранные поля. Проверяйте `row.kind` перед обращением к прошлой или новой версии. Здесь отсутствие одной стороны показано через `null`. Вид изменения позволяет отличить этот случай от пропущенного лимита.

## Проверьте вход перед публикацией

Добавьте в `before` запись `{ id: 2, limit: 85 }`. Локальный исполнитель вернёт `duplicate-diff-key`. Он не может выбрать, какой лимит действовал вчера. Если у каждого региона свой лимит, добавьте регион в обе таблицы и задайте `key: ["region", "id"]`. Пропущенный ключ даёт `missing-diff-key`. Подробнее в [справочнике ошибок](/foldy/ru/docs/troubleshooting.md).

Сохраняйте отдельную версию каждого входа. Два чтения живого источника могут вернуть как одну и ту же редакцию, так и разные. В пределах запуска используйте [материализацию](/foldy/ru/docs/streams-and-snapshots.md), между запусками сравнивайте версии файлов. Локальный исполнитель читает оба снимка. В Polars операции `Frame.diff` пока нет.

Чтобы проверить выбранные записи в **исходной** таблице, попробуйте `after.pipe(Frame.indexBy("id").loc([4, 1]))` и прочитайте результат. Сначала получите строку 4, затем 1. Если добавить в запрос 2, возникнет ошибка, поскольку во второй версии этого ключа уже нет.

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.diff`](/foldy/ru/docs/reference/frame/Frame.diff.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
