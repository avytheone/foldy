# Потоки и снимки

Поток позволяет начать работу до поступления всех строк. Снимок позволяет нескольким вычислениям использовать одни и те же строки. Отчёту, в котором над общей суммой показывается несколько исходных записей, часто нужно второе свойство.

## Сравните две подписки и два обращения к снимку

Источник увеличивает `revision` при начале каждой подписки. Сначала запросим первую строку. Потом построим новый отчёт, где детали и сводка должны относиться к одному пакету.

```ts
import { Effect, Stream } from "effect"
import { Frame } from "@foldy/frame"

let revision = 0
const calls = Frame.fromStream(Stream.suspend(() => {
  const batch = ++revision
  return Stream.make({ batch, delay: 7 }, { batch, delay: 2 })
}))

const run = Effect.gen(function* () {
  const first = yield* Frame.stream(calls).pipe(Stream.take(1), Stream.runCollect)
  const shared = yield* Frame.withMaterialized(calls, snapshot =>
    Effect.all({
      detail: Frame.preview(snapshot, { rows: 1 }),
      summary: snapshot.pipe(
        Frame.summarize($ => ({ count: Frame.count(), batch: Frame.max($.batch) })),
        Frame.collect,
      ),
    }))
  return { first, shared, revision }
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "first":[{"batch":1,"delay":7}],
  "shared":{"detail":[{"batch":2,"delay":7}],"summary":[{"count":2,"batch":2}]},
  "revision":2
}
```

Первая подписка увидела пакет 1. Материализация запустила вторую подписку и сохранила пакет 2. Оба расчёта внутри функции увидели пакет 2. Если бы обе ветви получили сам источник, они могли бы запустить две независимые подписки.

## Где расходуется память

Вызов `Frame.stream` возвращает Stream. К ошибкам и сервисам источника добавляются исполнитель и ошибки выполнения. Локальный фильтр может работать по мере поступления записей. Последующий `Stream.take` позволяет завершить подписку досрочно. Сортировке могут понадобиться все входные строки до выдачи первой. Соединению может понадобиться индекс всей второй таблицы. Сам по себе поток результатов не гарантирует фиксированного расхода памяти.

Вызов `Frame.withMaterialized` полностью читает локальный результат. Поместите фильтры и проекции **до** снимка, чтобы сократить его размер. Бесконечному входу нужно условие остановки. Завершите чтение снимка внутри переданной функции. Если вернуть зависящий от него план и прочитать его позже, возможна ошибка `Frame.ExpiredMaterialization`.

## Выберите срок жизни

| Задача | Что использовать | Кто освобождает данные |
| --- | --- | --- |
| Первые строки | `Frame.preview` | Полученным массивом владеет вызывающий код |
| Однократная обработка | `Frame.stream` или `Frame.run` | Подписка закрывается при завершении |
| Несколько локальных результатов по одному входу | `Frame.withMaterialized` | Область действия переданной функции |
| Общий снимок для нескольких операций в одной области | `Frame.materialize` | Внешняя область Effect |
| Повторное чтение в другом процессе | [Запись файла](/foldy/ru/docs/destinations.md) | Приложение отвечает за файл и его версию |

Исполнитель Polars не предоставляет поток строк Foldy и локальные снимки. Для большого нативного результата используйте [запись Parquet](/foldy/ru/docs/parquet.md). Для последовательной обработки локального источника [ограничьте поток и его результат](/foldy/ru/docs/large-inputs.md).

## API в коде

[`Frame.fromStream`](/foldy/ru/docs/reference/frame/Frame.fromStream.md) · [`Frame.stream`](/foldy/ru/docs/reference/frame/Frame.stream.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.max`](/foldy/ru/docs/reference/frame/Frame.max.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
