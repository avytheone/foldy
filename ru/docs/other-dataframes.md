# Переход с pandas, Polars и SQL

Сначала сформулируйте вопрос, на который отвечает запрос. Определите ключ, ожидаемое число строк и смысл пропуска. От этих решений зависит результат даже у методов со знакомыми именами.

## Как выразить знакомые операции

| Знакомая операция | В Foldy | Что проверить |
| --- | --- | --- |
| `read_csv` | `Source.csv` | Задайте схему декодирования текста и предоставьте сервисы для доступа к [файлу](/foldy/ru/docs/csv.md). |
| `filter`, `WHERE` | `Frame.where` | Функция получает выражения. Строку сохраняет только истинное условие. |
| `assign`, `with_columns` | `Frame.derive` | Сослаться на новое поле можно на следующем шаге. |
| `SELECT` | `Frame.select` | Выберите поля и задайте имена в результате. |
| `groupby` и затем `agg` | `Frame.groupBy` и `Frame.summarize` | Ключи остаются обычными столбцами таблицы. |
| `transform`, `OVER` | `Frame.window` | От разбиения и порядка зависят строки, участвующие в расчёте для каждой записи. |
| `merge`, `JOIN` | `Frame.join` | Объявите кратность и заранее переименуйте одноимённые поля. |
| `head` | `Frame.preview` или `Frame.limit` | Предпросмотр читает строки. Лимит становится частью плана. |

У фрейма нет неявного индекса строк. Если измерение определяется номером или временем, оставьте его в отдельном поле. Чтобы выбрать строки в порядке заданных ключей, добавьте в план `Frame.indexBy("id").loc([3, 1])`. Для переноса данных в другой запрос используйте соединение по явным ключам.

## Два пропущенных ключа

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const calls = Frame.fromRows([{ id: 1 }, { id: null }])
const lookup = Frame.fromRows([
  { id: 1, name: "Central" },
  { id: null, name: "Unassigned" },
])
const plan = calls.pipe(Frame.join(lookup, {
  how: "left", on: ["id"], cardinality: "many-to-one",
}))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

```json
[{"id":1,"name":"Central"},{"id":null,"name":null}]
```

В [pandas.merge](https://pandas.pydata.org/docs/reference/api/pandas.merge.html) пропуски в ключах могут образовать пару. В Foldy вторая строка остаётся без пары. Если нужна группа «Без назначения», явно [обработайте пропуски](/foldy/ru/docs/missing-values.md) с обеих сторон. Подстановка, которая встречается среди настоящих ключей, соединит чужие строки.

Добавьте в справочник ещё одну строку с `id: 1`. Благодаря ограничению кратности вместо удвоенного числа остановок получим ошибку `duplicate-join-key`. Перед сверкой итогов [проверьте обе стороны соединения](/foldy/ru/docs/join-tables.md).

## Сначала посчитайте группы, затем проверьте суммы

На этих данных можно различить измеренный ноль, пропуск в измерениях и пропуск в ключе. Перед переносом рабочего отчёта запустите пример в [репозитории](/foldy/ru/docs/start.md).

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const events = Frame.fromRows([
  { service: "api", ms: 0 },
  { service: "web", ms: null },
  { service: null, ms: 12 },
])
const plan = events.pipe(
  Frame.groupBy($ => ({ service: $.service })),
  Frame.summarize($ => ({ total: Frame.sum($.ms), n: Frame.count() })),
  Frame.orderBy($ => [$.service.asc()]),
)
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

```json
[
  {"service":"api","total":0,"n":1},
  {"service":"web","total":null,"n":1},
  {"service":null,"total":12,"n":1}
]
```

Получились **три** группы. Foldy сохраняет группу с пропущенным ключом. В [pandas.DataFrame.groupby](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.groupby.html) она по умолчанию теряется. Для сравнения задайте в pandas `dropna=False`.

У обоих названных сервисов по одной строке. Ноль измерен только у `api`. Для `web` сумма в Foldy равна `null`. В [Python API Polars](https://docs.pola.rs/api/python/stable/reference/expressions/api/polars.Expr.sum.html) сумма столбца из одних пропусков равна нулю. Исполнитель `@foldy/polars` реализует операции Foldy. При переносе сверьте исходный расчёт с новым на таком небольшом наборе данных.

## Когда выполняется запрос

Если вы работали с [выражениями Polars](https://docs.pola.rs/user-guide/concepts/expressions-and-contexts/), то узнаете проекцию и групповую сводку. В Foldy их фазы видны и в [типе выражения](/foldy/ru/docs/expressions.md). `Frame.collect` возвращает Effect. При запуске он обращается к предоставленному исполнителю и получает строки в JavaScript. Чтобы порядок был воспроизводимым, задайте `Frame.orderBy` с дополнительным ключом для совпадений.

Для массива подходит `Frame.local`. Чтобы выполнить нативный [запрос к Parquet в Polars](/foldy/ru/docs/polars.md), объявите совместимый источник и предоставьте слой Polars. Сравните результаты на маленьких данных [обоими способами](/foldy/ru/docs/source-parity.md), в том числе с пропущенными ключами и пустым входом.

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md)
