# Разворот таблицы

**Разворот** превращает значения одного поля в заголовки столбцов. Так удобнее сравнить категории рядом. Обратная операция возвращает каждую категорию в отдельную строку для графика или следующего расчёта.

**Разворот таблицы**. За понедельник зафиксировали 8 ошибок на сайте и 3 в приложении. Как их показать?

- Строка на день → Пн → сайт 8 · приложение 3. В широкой таблице числа стоят рядом. Их удобно сравнивать глазами.
- Строка на канал → 2 строки за понедельник. В длинной таблице канал записан в отдельном столбце. На графике удобно назначить ему цвет.

Владельцу нужна строка на альбом с двумя столбцами продаж. Для графика удобнее отдельная строка на каждый канал. Оба представления можно получить из одного расчёта.

## Подготовьте по значению на ячейку

В двух магазинных чеках есть Relay. Сначала сложите количества, чтобы в ячейку `shop` попало одно значение.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const sales = Frame.fromRows([
  { title: "Relay", channel: "shop", units: 1 },
  { title: "Orbit", channel: "shop", units: 2 },
  { title: "Relay", channel: "web", units: 2 },
  { title: "Relay", channel: "shop", units: 1 },
])
const sheet = sales.pipe(
  Frame.groupBy($ => ({ title: $.title, channel: $.channel })),
  Frame.summarize($ => ({ copies: Frame.sum($.units) })),
  Frame.pivot({
    index: ["title"], columns: "channel", values: "copies",
    levels: ["shop", "web"], fill: 0,
  }),
  Frame.orderBy($ => [$.title.asc()]),
)
console.table(await Effect.runPromise(Frame.collect(sheet).pipe(Effect.provide(Frame.local))))
```

| title | shop | web |
| --- | ---: | ---: |
| Orbit | 2 | 0 |
| Relay | 2 | 2 |

`index` определяет строку. `columns` указывает поле, значения которого станут столбцами. `levels` заранее задаёт их имена, поэтому TypeScript знает форму результата. `values` выбирает содержимое ячейки. Две записи для одной ячейки или незнакомая категория дают `DataViolation`.

## Решите, что значит пустая ячейка

В полной выгрузке продаж Orbit через сайт нет. Здесь подходит `fill: 0`. Если выгрузка с сайта могла потеряться, возьмите `fill: null`. Пропуск в существующей записи в обоих случаях останется пропуском.

## Подготовьте строки для графика

[Полный пример](/foldy/ru/docs/examples/frame/pivot.md) добавляет `Frame.unpivot({ columns: ["shop", "web"], namesTo: "channel", valuesTo: "copies" })`. Теперь каждый альбом даёт две строки в порядке `columns`. Ноль у Orbit сохраняется, как сохранился бы и пропуск.

Прочие поля сохраняются в каждой строке. Задайте `namesTo` и `valuesTo` разные имена, свободные среди сохранённых полей. После [суммирования](/foldy/ru/docs/aggregation.md) исходные чеки восстановить уже нельзя.

[Зачем здесь магазин пластинок? Введение в практикум Side B](/foldy/ru/docs/side-b.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.pivot`](/foldy/ru/docs/reference/frame/Frame.pivot.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
