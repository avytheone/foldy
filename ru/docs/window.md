# Оконные функции

**Окно** позволяет при расчёте для каждой строки заглянуть в соседние и сохранить исходные строки. Чтобы узнать прирост, разделите наблюдения по объектам, упорядочьте по времени и проверьте, как давно был предыдущий замер.

**Окно и предыдущая строка**. Счётчик показал 100 в понедельник и 160 в среду. Вторничного замера нет.

- С прошлого замера → +60. Предыдущая строка относится к понедельнику. Изменение охватывает два дня.
- Со вчерашнего дня → Неизвестно. Проверьте и дату предыдущей строки. Без вторника прирост только за среду неизвестен.

В понедельник на полке было пять экземпляров Relay, в среду остался один. Во вторник остатки не посчитали. Можно ли утверждать, что четыре копии продали за ночь?

## Найдите предыдущую строку

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const counts = Frame.fromRows([
  { title: "Relay", day: 1, copies: 5 },
  { title: "Relay", day: 2, copies: null },
  { title: "Relay", day: 3, copies: 1 },
])

const daily = counts.pipe(
  Frame.window({
    partitionBy: $ => [$.title],
    orderBy: $ => [$.day.asc()],
    derive: ($, w) => ({ prior: w.lag($.copies) }),
  }),
  Frame.where($ => $.day.eq(3)),
)
console.table(await Effect.runPromise(Frame.collect(daily).pipe(Effect.provide(Frame.local))))
```

`partitionBy` начинает отдельную последовательность для каждого названия. `orderBy` упорядочивает дни внутри неё. `w.lag` берёт предыдущее значение. Для среды `prior` равен `null`, поскольку вторничный остаток неизвестен. У первой строки каждого раздела тоже нет предшественника.

## Место фильтра меняет вопрос

Какая строка окажется перед средой? Переключите набор строк **до** окна. Для наглядности оставим все дни после окна и посчитаем `drop` через `$.prior.sub($.copies)`.

[Открыть интерактивный пример](/foldy/ru/docs/window/#demo-window)

[Запустите обе версии](/foldy/ru/docs/examples/frame/window.md). Если поставить `Frame.requireValues("copies")` **до** окна, после понедельника сразу идёт среда. Теперь можно сказать, что **с прошлого подсчёта** пластинок стало на четыре меньше. В какой день изменился остаток и были ли возвраты, мы по-прежнему не знаем.

Если в один день было несколько подсчётов, добавьте уникальный ключ сортировки. Порядок в окне определяет соседей. Порядок вывода задайте отдельно через `Frame.orderBy`. Второе окно может использовать столбцы, добавленные первым.

## Добавьте максимум к каждой строке

Чтобы рядом с каждым остатком появился максимум, укажите `frame: "whole-partition"` и `derive: ($, w) => ({ peak: w.max($.copies) })`. Опустите `orderBy`. У Relay во все три дня будет пять, включая вторник. Если в группе одни пропуски, максимум равен `null`.

`partitionBy: () => []` объединяет всю таблицу в один раздел. Если нужна одна строка на альбом, используйте [группировку и сводку](/foldy/ru/docs/aggregation.md).

[Зачем здесь магазин пластинок? Введение в практикум Side B](/foldy/ru/docs/side-b.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
