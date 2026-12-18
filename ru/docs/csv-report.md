# Из двух CSV в отчёт JSONL

Сколько времени посылка проводит в очереди на каждом складе? В одном файле хранятся сканирования при входе в очередь, в другом — склад для каждого заказа. Посчитаем **среднее ожидание по сканированиям с известным временем**. В отчёте должно быть видно, где очередь двигалась медленно, а где перестали работать таймеры.

## Определите, что означает одна строка

| Файл | Одна строка | Может ли заказ повторяться? |
| --- | --- | --- |
| `scans.csv` | Одно попадание в очередь и время ожидания в секундах, если его удалось измерить | Да |
| `orders.csv` | Склад, назначенный заказу | Нет |
| `report.jsonl` | Все сканирования на одном складе | Номера заказа уже нет |

Заказ A1 отсканировали четыре раза. Пустое время означает, что таймер не сработал. Ноль означает, что посылка прошла сразу. Заказа C3 нет в справочнике. Сохраним его сканирование в отдельной группе, чтобы сошлось общее число строк.

## Запустите расчёт

После [подготовки](/foldy/ru/docs/start.md) сохраните программу в `report.ts` в корне репозитория и выполните `bun report.ts`. Она создаст оба файла, запишет отчёт и прочитает его по выходной схеме. При выходе из области действия ресурсов временный каталог удалится.

```ts
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const Seconds = Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0))
const Wait = Schema.Union([
  Schema.Literal("").transform("null"),
  Schema.String,
]).pipe(Schema.decodeTo(Schema.fromJsonString(Schema.NullOr(Seconds))))
const Scan = Schema.Struct({ order: Schema.NonEmptyString, wait: Wait })
const Order = Schema.Struct({
  order: Schema.NonEmptyString, hub: Schema.NonEmptyString,
})
const Report = Schema.Struct({
  hub: Schema.NullOr(Schema.NonEmptyString),
  scans: Schema.Int, timed: Schema.Int, mean: Schema.NullOr(Seconds),
})

const job = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const scans = join(dir, "scans.csv")
  const orders = join(dir, "orders.csv")
  const output = join(dir, "report.jsonl")
  yield* fs.writeFileString(scans,
    "order,wait\nA1,0\nA1,10\nA1,\nA1,20\nA4,30\nB2,\nC3,2\n")
  yield* fs.writeFileString(orders, "order,hub\nA1,North\nA4,North\nB2,South\n")

  const lookup = Source.csv(orders, { schema: Order })
  const report = Source.csv(scans, { schema: Scan }).pipe(
    Frame.join(lookup, {
      on: ["order"], how: "left", cardinality: "many-to-one",
    }),
    Frame.groupBy($ => ({ hub: $.hub })),
    Frame.summarize($ => ({
      scans: Frame.count(),
      timed: Frame.countWhere($.wait.isNotNull()),
      mean: Frame.mean($.wait),
    })),
    Frame.orderBy($ => [$.hub.asc()]),
  )

  yield* report.pipe(Frame.run(Destination.jsonl(output, { schema: Report })))
  return yield* Source.jsonl(output, { schema: Report }).pipe(Frame.collect)
})

const services = Layer.merge(NodeFiles.layer, Frame.local)
const result = await Effect.runPromise(job.pipe(Effect.scoped, Effect.provide(services)))
console.log(JSON.stringify(result))
```

```json
[
  {"hub":"North","scans":5,"timed":4,"mean":15},
  {"hub":"South","scans":1,"timed":0,"mean":null},
  {"hub":null,"scans":1,"timed":1,"mean":2}
]
```

## Сверьте результат

- **North**. Из пяти сканирований время известно для четырёх. Получаем `(0 + 10 + 20 + 30) / 4 = 15` секунд. Если сначала усреднить по каждому заказу, а потом дать обоим заказам равный вес, получится `(10 + 30) / 2 = 20`. Так оценивают среднее ожидание для типичного заказа.
- **South**. Единственное сканирование осталось без времени. Нулевое среднее создало бы видимость идеальной работы при неисправном таймере.
- **Склад неизвестен**. Сюда попало седьмое сканирование. Схема входа отвергает пустые названия складов. Поэтому `hub: null` мог появиться только после [левого соединения](/foldy/ru/docs/join-tables.md). Несколько заказов без склада попали бы в общую группу.

В консоли показан **массив после чтения** через `Frame.collect`. В самом файле три объекта, каждый на отдельной строке. Последнее чтение нужно для проверки маленького отчёта. Для записи через `Frame.run` не требуется собирать вход в массив. Локальные соединение, группировка и сортировка [требуют памяти](/foldy/ru/docs/large-inputs.md).

## Проследите за типами и проверками

1. [При чтении CSV](/foldy/ru/docs/csv.md) получаем `wait: number | null`. Кодек принимает и пустую ячейку, и текст `null`. Значение `-10` вызовет ошибку на входе.
2. `Frame.join` добавляет `hub: string | null`. Соединение сохраняет семь сканирований. Ограничение «многие к одному» проверяет уникальность ключей справочника при выполнении.
3. После `Frame.groupBy` и `Frame.summarize` поле `order` исчезает. В `Frame.count` входят все сканирования. Число успешных замеров совпадает со знаменателем среднего. Локальная сортировка помещает неизвестный склад в конец.
4. `Destination.jsonl` проверяет выходную схему при кодировании. Слой `NodeFiles.layer` предоставляет чтение и запись файлов, `Frame.local` выполняет запрос. Чтобы сохранить результат, выберите путь за пределами временного каталога и [задайте режим записи](/foldy/ru/docs/destinations.md).

## Проверьте плохие данные

Измените одну строку входа, предскажите результат и запустите программу снова.

| Изменение | Что проверить |
| --- | --- |
| Заменить пустое значение у A1 на `0` | Среднее North упадёт до 12 секунд. В расчёт войдут все пять сканирований. |
| Заменить `A1,10` на `A1,-10` | Ошибка `RecordError.schema` в записи 3 с учётом заголовка. Проверьте единицы измерения в источнике. |
| Добавить в справочник вторую строку `A1,North` | Ошибка `duplicate-join-key` даже при совпадающих названиях. Снятие проверки кратности скроет проблему. |
| Оставить в справочнике только заголовок | Одна группа с `hub: null`, семь сканирований, пять замеров, среднее 12,4. |
| Оставить в файле сканирований только заголовок | Групп нет, в выходном файле нет записей. |

Если что-то ещё пошло не так, [найдите правило или тег ошибки](/foldy/ru/docs/troubleshooting.md). Для воспроизводимого отчёта сохраните версии обоих входных файлов. При независимом чтении содержимое одного из них может успеть измениться.

## API в коде

[`Source.csv`](/foldy/ru/docs/reference/io/Source.csv.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`expr.isNotNull`](/foldy/ru/docs/reference/frame/expr.isNotNull.md) · [`Frame.mean`](/foldy/ru/docs/reference/frame/Frame.mean.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.run`](/foldy/ru/docs/reference/frame/Frame.run.md) · [`Destination.jsonl`](/foldy/ru/docs/reference/io/Destination.jsonl.md) · [`Source.jsonl`](/foldy/ru/docs/reference/io/Source.jsonl.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`NodeFiles.layer`](/foldy/ru/docs/reference/io/node/NodeFiles.layer.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
