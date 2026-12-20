# Обработать пропущенные значения

Среди длительностей запросов встречаются пропуски и настоящий ноль. Посчитаем полученные записи, сравним два средних и подготовим таблицу с обязательными числами. После [настройки](/foldy/ru/docs/start.md) сохраните файл `missing.ts` и выполните `bun missing.ts`.

Для наблюдений во времени [сравните прямое и обратное заполнение](/foldy/ru/docs/window.md). От направления зависит, какие замеры можно использовать для подстановки.

## Измерьте эффект подстановки

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const readings: { id: number, ms?: number | null | undefined }[] = [
  { id: 1, ms: 0 }, { id: 2, ms: 10 }, { id: 3, ms: null },
  { id: 4, ms: undefined }, { id: 5 },
]
const all = Frame.fromRows(readings)
const audit = all.pipe(Frame.summarize($ => ({
  total: Frame.count(),
  missing: Frame.countWhere($.ms.isNull()),
  measuredMean: Frame.mean($.ms),
  filledMean: Frame.mean($.ms.fillNull(0)),
})))
const clean = all.pipe(Frame.requireValues("ms"))
const read = Effect.all({ audit: Frame.collect(audit), clean: Frame.collect(clean) })
console.log(JSON.stringify(await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "audit":[{"total":5,"missing":3,"measuredMean":5,"filledMean":2}],
  "clean":[{"id":1,"ms":0},{"id":2,"ms":10}]
}
```

Измеренный ноль входит в выборку. Среднее по измерениям равно `(0 + 10) / 2`. После подстановки нулей в знаменателе оказывается пять. Для числа повторных запросов такое правило подошло бы, если отправитель пропускает поле только при отсутствии повторов. При сбое таймера мы таким способом выдумаем три мгновенных ответа.

## Выберите правило и место его применения

- **Отметить пропуск.** `expr.isNull` распознаёт `null`, явный `undefined` и отсутствие поля. Через `Frame.where($ => $.ms.isNull())` можно увидеть записи 3, 4 и 5. JSON пропускает свойства со значением `undefined`. Для различения этих случаев нужна исходная запись.
- **Удалить пропуск.** `Frame.requireValues("ms")` отбрасывает эти строки и уточняет `Frame.Row<typeof clean>`. Поле `ms` становится обязательным числом. Фильтр с `.isNotNull()` оставит те же записи и сохранит исходный тип.
- **Заменить пропуск.** Примените `expr.fillNull` в проекции или расчёте. Чтобы сохранить след исходного пропуска, на том же шаге добавьте второй столбец с выражением `$.ms.isNull()`.

`NaN` и бесконечности считаются присутствующими значениями. Если нужны конечные числа, при [проверке входа](/foldy/ru/docs/validate-input.md) используйте `Schema.Finite` для чисел или `Schema.fromJsonString(Schema.Finite)` для чисел в тексте формата JSON. В закреплённой версии Effect схема `Schema.FiniteFromString` превращает и `""`, и `" "` в ноль. Пустая ячейка CSV изначально текстовая. Задайте правило её обработки в [схеме CSV](/foldy/ru/docs/csv/#прочитайте-и-запишите-числа-с-пропусками).

Чтобы проверить несколько столбцов вместе, [посчитайте доли пропусков и повторы](/foldy/ru/docs/quality.md) через `Quality.profile`. К одному профилю можно применить разные правила без повторного чтения данных.

Когда измерений нет, среднее по всей таблице равно `null`. [Групповой отчёт](/foldy/ru/docs/group-report.md) может сохранить сервис без единого измерения. Если сначала удалить все пропуски, он может исчезнуть.

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`expr.isNull`](/foldy/ru/docs/reference/frame/expr.isNull.md) · [`Frame.mean`](/foldy/ru/docs/reference/frame/Frame.mean.md) · [`expr.fillNull`](/foldy/ru/docs/reference/frame/expr.fillNull.md) · [`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
