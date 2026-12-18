# От плана к результату

Если использовать запрос дважды, получим ли мы один ответ? Посчитаем обращения к источнику. Для наглядности он будет возвращать разное опоздание при каждом чтении.

## Проследите чтение

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const source = Frame.fromEffect(Effect.sync(() => [{ delay: ++reads }]))
const plan = source.pipe(
  Frame.where($ => $.delay.gt(0)),
  Frame.select($ => ({ minutes: $.delay })),
)
const stages = Frame.explain(plan).nodes.map(node => node.kind)
const read = Frame.collect(plan)
const program = Effect.gen(function* () {
  yield* Frame.check(plan)
  const before = reads
  const first = yield* read
  const second = yield* read
  return { stages, before, first, second }
})
console.log(JSON.stringify(await Effect.runPromise(program.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "stages":["fromEffect","filter","select"],
  "before":0,
  "first":[{"minutes":1}],
  "second":[{"minutes":2}]
}
```

Во время построения `plan` вызываются функции построения выражений. Они описывают, как читать и преобразовывать данные. Метод `Frame.explain` синхронно обходит это описание. В `nodes` узлы перечислены в порядке зависимостей. У соединения два входа, поэтому план может быть графом.

Вызов `Frame.check` возвращает Effect. Он просит конкретный исполнитель подготовить план. После проверки наш счётчик по-прежнему равен нулю. Здесь исполнитель может отвергнуть неподдерживаемую операцию. Подтвердить наличие файла или уникальность каждого ключа без доступа к данным он не сможет.

Вызов `Frame.collect` даёт повторно используемую инструкцию получения строк. Каждый `yield* read` запускает её. Мы один раз предоставили `Frame.local` для общего исполнителя. При этом счётчик показывает два отдельных чтения.

## Где происходит работа

| Зона ответственности | Пример |
| --- | --- |
| Источник | `Frame.fromEffect` описывает чтение. `Source.csv` добавляет разбор и декодирование. `Parquet.scan` описывает столбцы файла. |
| План | Фильтр, проекция и сводка определяют логический результат. |
| Исполнитель | `Frame.local` работает с локальными источниками. Исполнитель Polars переводит поддерживаемые планы Parquet в нативные операции. |
| Потребитель | `Frame.collect` собирает массив. `Frame.run` передаёт данные приёмнику. `Frame.write` запрашивает нативную выгрузку. |
| Среда выполнения Effect | Предоставляет сервисы, управляет выполнением и сообщает об успехе, ошибке или прерывании. |

Даже обычный путь к файлу имеет разный смысл для разных источников. [Чтение CSV](/foldy/ru/docs/csv.md) использует файловую систему Effect и локальный исполнитель. [Сканирование Parquet](/foldy/ru/docs/parquet.md) задаёт план для совместимого исполнителя. Одна замена слоя не превратит поток байтов CSV в сканирование Parquet.

## У кого остаётся результат

Переменная с фреймом даёт доступ к общему описанию запроса. Для повторного расчёта на тех же строках возьмите [снимок с ограниченным сроком жизни](/foldy/ru/docs/streams-and-snapshots.md) или сохраните версию входных данных. При записи через `Frame.write` исполнитель создаёт файл напрямую. Приложению не приходится сначала получать весь результат.

Массив `requires` в `Frame.explain` перечисляет операции плана. Требования Effect, например файловая система, отражены в [типе программы](/foldy/ru/docs/effect-and-errors.md). План может одновременно нуждаться в сервисе и содержать операцию, недоступную выбранному исполнителю.

## API в коде

[`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.explain`](/foldy/ru/docs/reference/frame/Frame.explain.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
