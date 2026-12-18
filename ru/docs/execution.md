# Планы и снимки

**План** описывает, что сделать при запуске. Два запуска могут дважды прочитать источник. Если список и итог должны совпасть, сохраните **снимок** строк и выполните оба расчёта по нему. Для этого понадобится память.

**План и снимок**. Пока отчёт считал файлы и строил список, завершилась загрузка. Сначала было 9 файлов.

- Два чтения → Счётчик 9 · в списке 10. Один и тот же план при повторном выполнении может увидеть другие данные.
- Общий снимок → Счётчик 9 · в списке 9. Оба расчёта читают сохранённый результат. Новый файл попадёт в следующий отчёт.

В вечернем отчёте один чек на две пластинки. Итог показывает четыре. Между двумя чтениями одного запроса касса приняла ещё одну продажу.

## Разделите построение и выполнение

При построении фрейма сохраняется план. При запуске он может открыть файл, вызвать сервис или подписаться на поток. Повторный запуск повторяет эту работу. [Пример с меняющейся кассой](/foldy/ru/docs/examples/frame/snapshot.md) показывает разницу.

[Открыть интерактивный пример](/foldy/ru/docs/execution/#demo-execution)

## Изучите план до чтения

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Stock = Schema.Struct({ title: Schema.String, copies: Schema.Finite })
const input = Effect.sync(() => {
  console.log("Reading the till")
  return [{ title: "Orbit", copies: 2 }]
})
const plan = Frame.fromEffect(input, { schema: Stock }).pipe(
  Frame.where($ => $.copies.lt(3)),
)

console.log(Frame.explain(plan))
const program = Effect.gen(function*() {
  yield* Frame.check(plan)
  return yield* Frame.collect(plan)
})
console.log(await Effect.runPromise(program.pipe(Effect.provide(Frame.local))))
```

Строка `Reading the till` появится один раз. `Frame.explain` синхронно возвращает объект `Frame.PlanView`. Идите от `root` по `nodes` и `inputs`, чтобы проследить судьбу поля. В `fields` перечислены известные столбцы. У массива без схемы список может быть пустым, поскольку строки ещё не читались. В `requires` указаны операции. Идентификаторы узлов действуют в пределах этого описания.

`Frame.check` просит выбранный движок проверить план. Сервисы источника и декодера для этого не нужны. Так можно заметить неизвестное поле схемы или неподдерживаемую операцию. Дубликаты ключей, доступность файла и разрешение на выгрузку проверяются при выполнении. Исполнитель снова проверит план при запуске, отдельный вызов необязателен.

## Прочитайте один раз для двух расчётов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const sales = Frame.fromRows([{ id: 1, units: 2 }, { id: 2, units: 3 }])
const report = Frame.withMaterialized(sales, snapshot => Effect.all({
  receipts: Frame.collect(snapshot),
  totals: snapshot.pipe(
    Frame.summarize($ => ({ units: Frame.sum($.units) })),
    Frame.collect,
  ),
}))
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

`withMaterialized` читает весь вход, даёт расчётам общий снимок и освобождает его при успехе, ошибке или прерывании. Возвращайте готовые результаты. Чтение освобождённого снимка даёт `ExpiredMaterialization`. Если время жизни уже задано, вызовите `const snapshot = yield* Frame.materialize(plan)` внутри `Effect.scoped`.

## Оцените стоимость снимка

Локальный исполнитель хранит строки в памяти. Фильтруйте раньше, если от этого не меняется смысл вопроса. Считайте записи и вложенные значения неизменяемыми. Снимок фиксирует состав строк без глубокого копирования каждого объекта. Два снимка разных файлов не гарантируют один момент времени. Для такой гарантии нужны версионированные входы или транзакция.

Общий [слой](/foldy/ru/docs/layers.md) позволяет переиспользовать экземпляр сервиса в графе зависимостей. Снимок даёт нескольким расчётам данные одного чтения.

[Зачем здесь магазин пластинок? Введение в практикум Side B](/foldy/ru/docs/side-b.md)

## Ваше решение

В предпросмотре два чека, в итоговой строке три. Между чтениями касса приняла ещё один чек. Как отличить ошибку отчёта от рассинхронизации?

Сначала проверьте предел предпросмотра. Затем выполните оба запроса к одному снимку внутри Frame.withMaterialized. Сверьте полный счётчик с итогом на этом снимке. Запишите версию входа. Общий исполнитель допускает два независимых чтения.

## API в коде

[`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/ru/docs/reference/frame/expr.lt.md) · [`Frame.explain`](/foldy/ru/docs/reference/frame/Frame.explain.md) · [`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md)
