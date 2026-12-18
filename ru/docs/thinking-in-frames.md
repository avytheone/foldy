# Как мыслить фреймами

На каком маршруте автобусы чаще опаздывают? Прежде чем выбирать функцию, закончите фразу **«Одна строка — это…»**. На входе у нас одно плановое прибытие на остановку. В ответе одна строка будет описывать целый маршрут.

## Начните с ответа

Будем считать опозданием задержку больше пяти минут. Если замера нет, о пунктуальности рейса ничего сказать нельзя. На маршруте T7 задержки составили 7 минут, пропуск и 5 минут. Из двух прибытий с замерами опоздало одно. Выведем рядом с долей число замеров, чтобы читатель видел, на скольких наблюдениях основан вывод.

Пройдите запрос по шагам. Код показывает, что поменялось, тип — какие поля доступны на следующем шаге. В таблице виден результат, который получился бы, **если остановиться здесь**.

[Открыть интерактивный пример](/foldy/ru/docs/thinking-in-frames/#demo-pipeline)

## Выполните запрос целиком

После [подготовки](/foldy/ru/docs/start.md) сохраните файл `routes.ts` в корне репозитория и выполните `bun routes.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const calls = Frame.fromRows([
  { route: "T7", delay: 7 },
  { route: "T7", delay: null },
  { route: "T7", delay: 5 },
  { route: "M2", delay: 2 },
])
const known = calls.pipe(Frame.requireValues("delay"))
const timed = known.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
const report = timed.pipe(
  Frame.groupBy($ => ({ route: $.route })),
  Frame.summarize($ => ({ n: Frame.count(), lateShare: Frame.share($.late) })),
  Frame.orderBy($ => [$.route.asc()]),
)

const read = Frame.collect(report).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

```json
[{"route":"M2","n":1,"lateShare":0},{"route":"T7","n":2,"lateShare":0.5}]
```

Среди замеров на T7 опоздал один автобус из двух, на M2 единственный автобус пришёл вовремя. Этого мало, чтобы судить обо всём расписании. В обоих вариантах `Frame.share` возвращает `number | null`, поскольку без известных ответов доля не определена.

В результате исчезло поле `delay`. Когда мы просим ответ **по каждому маршруту**, у строки уже нет одной конкретной задержки. `Frame.groupBy` задаёт ключи группировки. `Frame.summarize` определяет, как свести наблюдения с одним ключом к общей строке. Вместе они меняют смысл строки.

## Прочитайте тип как контракт

Наведите курсор на `timed` в редакторе. Одной строке по-прежнему соответствует одно прибытие с замером. В `Frame.Row<typeof timed>` есть поля `route: string`, `delay: number` и `late: boolean`. Через `Frame.select` можно оставить только два из них. Обращение к отброшенному полю на следующем шаге даст ошибку типов.

Кроме типа строки у фрейма есть ещё два параметра.

| Параметр `Frame<A, E, R>` | Здесь | При внешнем источнике |
| --- | --- | --- |
| `A` | Текущая строка | Декодированные поля, затем поля после каждого шага |
| `E` | `never` | Ошибки источника и декодера |
| `R` | `never` | Сервисы для чтения данных |

Большинство преобразований меняют только `A`. При соединении фреймов объединяются ошибки и требования обоих входов. `Frame.collect` добавляет требование к исполнителю и возможность ошибки при выполнении. `Effect.provide(Frame.local)` предоставляет исполнитель. Последняя строка запускает программу.

## Решите, что сохранить

Переменная `timed` хранит **план**. При повторном запуске он может прочитать свежие данные. Посмотреть план без чтения можно через `Frame.explain(timed)`. Чтобы ответить на два вопроса по одним и тем же наблюдениям, сделайте [снимок](/foldy/ru/docs/streams-and-snapshots.md).

Попробуйте убрать `Frame.requireValues("delay")` и вычислить признак сразу на `calls`. Для T7 доля останется 0,5, но `n` станет равным 3. Дело в том, что `Frame.share` пропускает неизвестные значения, а `Frame.count` учитывает каждую строку. Какой знаменатель стоит показать читателю? Если у маршрута нет ни одного замера, в первом варианте он исчезнет из отчёта. Во втором останется с долей `null`.

Откуда у `delay` тип `number | null`? Проследите путь входных данных в главе [«Строки, столбцы и схемы»](/foldy/ru/docs/rows-and-schemas.md).

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.share`](/foldy/ru/docs/reference/frame/Frame.share.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
