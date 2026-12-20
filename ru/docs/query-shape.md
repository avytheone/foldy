# Что означает одна строка

Оба запроса ниже находят максимальное опоздание на маршруте. Диспетчеру нужна одна строка на маршрут. Пассажир хочет видеть максимум рядом с показанием на своей остановке. Расчёт одинаков, единицы результата разные.

## Свернуть группу или дополнить её строки

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const calls = Frame.fromRows([
  { route: "T7", stop: 1, delay: 7 },
  { route: "T7", stop: 2, delay: 5 },
  { route: "M2", stop: 1, delay: 2 },
])
const peakByRoute = calls.pipe(
  Frame.groupBy($ => ({ route: $.route })),
  Frame.summarize($ => ({ peak: Frame.max($.delay) })),
  Frame.orderBy($ => [$.route.asc()]),
)
const atEachStop = calls.pipe(
  Frame.window({
    partitionBy: $ => [$.route],
    frame: "whole-partition",
    derive: ($, w) => ({ peak: w.max($.delay) }),
  }),
  Frame.orderBy($ => [$.route.asc(), $.stop.asc()]),
)
const answer = Effect.all({
  routes: Frame.collect(peakByRoute),
  stops: Frame.collect(atEachStop),
})
console.log(JSON.stringify(await Effect.runPromise(answer.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "routes":[{"route":"M2","peak":2},{"route":"T7","peak":7}],
  "stops":[
    {"route":"M2","stop":1,"delay":2,"peak":2},
    {"route":"T7","stop":1,"delay":7,"peak":7},
    {"route":"T7","stop":2,"delay":5,"peak":7}
  ]
}
```

В `routes` нельзя однозначно определить `stop` или `delay`. Сохраняется ключ группировки. Сводка даёт одно значение для всей группы. Промежуточный тип `Frame.Grouped` обозначает незавершённый запрос. Завершите его через `Frame.summarize`, чтобы прочитать результат.

В `stops` окно вычисляет значение для раздела и добавляет его к каждой исходной строке. На второй остановке опоздание пять минут при максимуме семь на маршруте. Если сложить повторяющиеся максимумы, одно опоздание будет учтено дважды.

## Предскажите число строк

| Вопрос | Преобразование | Сколько строк получится |
| --- | --- | --- |
| Какие прибытия задержались? | `Frame.where` | Не больше, чем на входе |
| Какие поля описывают прибытие? | `Frame.select($ => …)` или `Frame.derive` | Столько же |
| Что произошло на каждом маршруте? | `Frame.groupBy` и `Frame.summarize` | По одной на ключ, ноль для пустого входа |
| Что произошло на всех маршрутах вместе? | `Frame.summarize` без группировки | Одна, даже для пустого входа |
| Каким было предыдущее опоздание? | `Frame.window` с `w.lag` | Столько же, возможны пропуски |
| Есть ли маршрут в расписании? | `Frame.join` с `how: "semi"` или `how: "anti"` | Часть исходных поездок или все, даже при повторах маршрута |
| Как называется маршрут? | `Frame.join` с `how: "left"` и `cardinality: "many-to-one"` | Столько же, если справочник пройдёт проверку |

При вызове с `Selection` метод `Frame.select` может сначала отобрать строки. Условие способно убрать часть строк, а список позиций — изменить порядок или повторить некоторые строки.

Представьте справочник, в котором у T7 **два** перевозчика. Для каждого прибытия теперь есть два совпадения. После соединения многие-ко-многим строка обозначает пару «прибытие и перевозчик». Это удобно для рассылки уведомлений обоим перевозчикам. При последующем расчёте общего времени ожидания пассажиров T7 будет учтён дважды. [Выберите ограничение кратности](/foldy/ru/docs/join-tables.md), чтобы неожиданное второе совпадение стало ошибкой.

## Порядок зависит от вопроса

Для максимума порядок не важен. Чтобы найти предыдущее показание, нужно выбрать порядок и способ разрешения совпадений. Внутренний `orderBy` окна определяет соседей. Итоговый `Frame.orderBy` определяет порядок показа. Фильтрация остановок до окна может изменить соседа. После окна она может скрыть строку, сохранив её влияние.

Уточните, что принимает следующий этап вычислений. Модели часто можно передать преобразованный фрейм напрямую. Если показатель относится ко всей группе, предварительно сверните группу или сделайте её единицей выборки. Проверить знаменатель на практике можно при [построении группового отчёта](/foldy/ru/docs/group-report.md).

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.max`](/foldy/ru/docs/reference/frame/Frame.max.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
