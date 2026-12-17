# Планы и снимки

**План** описывает, что сделать при запуске. Два запуска могут дважды прочитать источник. Если список и итог должны совпасть, сохраните **снимок** строк и выполните оба расчёта по нему. Для этого понадобится память.

<!-- idea:snapshot -->

В вечернем отчёте один чек на две пластинки. Итог показывает четыре. Между двумя чтениями одного запроса касса приняла ещё одну продажу.

## Разделите построение и выполнение

При построении фрейма сохраняется план. При запуске он может открыть файл, вызвать сервис или подписаться на поток. Повторный запуск повторяет эту работу. [Пример с меняющейся кассой](../../examples/snapshot.ts) показывает разницу.

<!-- interactive -->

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

Общий [слой](layers.md) позволяет переиспользовать экземпляр сервиса в графе зависимостей. Снимок даёт нескольким расчётам данные одного чтения.

[Зачем здесь магазин пластинок? Введение в практикум Side B](side-b.md)
