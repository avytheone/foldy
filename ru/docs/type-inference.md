# Как меняется тип запроса

Ещё до запуска редактор может ответить на три вопроса. Какие столбцы доступны следующему шагу? Что может помешать источнику выдать строки? Что должно предоставить приложение? Foldy хранит эти сведения по отдельности в `Frame<A, E, R>`.

## Прочитайте промежуточные типы

Наведите курсор на каждую переменную в программе. В тестовой строке опоздание задано числом, но схема намеренно допускает пропуск.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Input = Schema.Struct({
  route: Schema.String,
  delay: Schema.NullOr(Schema.Number),
})
const calls = Frame.fromRows([{ route: "T7", delay: 7 }], { schema: Input })
const known = calls.pipe(Frame.requireValues("delay"))
const flagged = known.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
const result = flagged.pipe(Frame.select($ => ({ id: $.route, late: $.late })))

type Output = Frame.Row<typeof result>
type SourceFailure = Frame.Error<typeof result>
type Dependencies = Frame.Services<typeof result>

const read = Frame.collect(result).pipe(Effect.provide(Frame.local))
const rows: ReadonlyArray<Output> = await Effect.runPromise(read)
console.log(JSON.stringify(rows))
```

```json
[{"id":"T7","late":true}]
```

| Переменная | Поля, доступные следующему шагу | Что стало известно |
| --- | --- | --- |
| `calls` | `route: string`, `delay: number \| null` | Схема задаёт декодированный вход |
| `known` | `route: string`, `delay: number` | Требуемое поле заполнено |
| `flagged` | Два предыдущих поля и `late: boolean` | Сравнение известных чисел даёт определённый ответ |
| `result` | `id: string`, `late: boolean` | Проекция выбирает все имена на выходе |

## Измените порядок

Замените три строки между `calls` и `type Output` одним из вариантов ниже. Стрелка указывает на тип строки, который TypeScript вывел на этом шаге. Что изменится при перестановке операций — значение, тип или сразу оба?

### Сначала фильтр

```text
const known = calls.pipe(Frame.requireValues("delay"))
const flagged = known.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
const result = flagged.pipe(Frame.select($ => ({ id: $.route, late: $.late })))
```

- `Frame.Row<typeof known>` → `{ route: string, delay: number }`
- `Frame.Row<typeof flagged>` → `{ delay: number, route: string, late: boolean }`
- `Frame.Row<typeof result>` → `{ id: string, late: boolean }`

```json
[{"id":"T7","late":true}]
```

В сравнении участвует число. В новом столбце всегда будет логическое значение.

### Сначала сравнение

```text
const flagged = calls.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
const known = flagged.pipe(Frame.requireValues("delay"))
const result = known.pipe(Frame.select($ => ({ id: $.route, late: $.late })))
```

- `Frame.Row<typeof flagged>` → `{ delay: number | null, route: string, late: boolean | null }`
- `Frame.Row<typeof known>` → `{ late: boolean | null, route: string, delay: number }`
- `Frame.Row<typeof result>` → `{ id: string, late: boolean | null }`

```json
[{"id":"T7","late":true}]
```

Вернулась та же строка. Компилятор всё ещё допускает пропуск в результате сравнения, поскольку в момент вычисления задержка могла быть неизвестна.

### Сначала проекция

```text
const ids = calls.pipe(Frame.select($ => ({ id: $.route })))
const result = ids.pipe(Frame.derive($ => ({ late: $.delay.gt(5) })))
```

- `Frame.Row<typeof ids>` → `{ id: string }`

```text
TS2339 Property 'delay' does not exist on type 'Fields<Values<{ readonly id: Expr<string, "row">; }>>'.
```

Проекция оставила только id. Вычислите late до удаления delay или сохраните delay в проекции.

В тестовой строке время известно. Компилятор учитывает все входы, которые допускает схема. Вызов `Frame.requireValues("delay")` сужает тип ровно одного столбца. Вычисленный раньше признак `late` сохраняет исходный тип. Если совсем убрать `delay`, TypeScript обнаружит обращение к отсутствующему столбцу до запуска.

Тип `Output` описывает последнюю форму строки. В `SourceFailure` по-прежнему остаётся `Schema.SchemaError`, поскольку первый шаг декодирует массив. Тип `Dependencies` равен `never`, этой схеме для декодирования не нужен сервис. Всё это характеристики **источника**. Вызову `Frame.collect` дополнительно нужен `Frame.Executor`, возможна ошибка `Frame.Failure`. После предоставления слоя в типе Effect у `read` не остаётся требований.

На одном этапе запроса все три вспомогательных типа дают `never`. Между `Frame.groupBy` и `Frame.summarize` мы работаем с `Frame.Grouped<A, K, E, R>`. Ключ группировки `K` уже известен, а столбцы результата ещё предстоит выбрать. Ошибки и сервисы сохраняются при группировке. Извлекайте их типы из фрейма перед группировкой или из готовой сводки.

## Сохраните сведения для следующего шага

Функция внутри `Frame.select` узнаёт входной тип из своего места в конвейере. У отдельно объявленной функции параметр можно описать как `Frame.Fields<Output>`. Если преобразование целиком используется с разными источниками, сохраните типы ошибок и сервисов через `Frame.Transform` или параметры типов. При явной записи `Frame<Output>` оба канала по умолчанию получают `never`.

Частая причина ошибок — перенос литерала в переменную. Внутри вызова соединения `on: ["route"]` выводится как фиксированный список. В отдельном объекте TypeScript может расширить его до `string[]`, который бывает пустым и допускает любые имена. Добавьте `as const` к объекту параметров для сохранения литеральных типов.

## Превратите сообщение компилятора в вопрос

- **Свойства нет.** Какая проекция его убрала? Какая сводка изменила смысл строки? Посмотрите `Frame.Row` прямо перед местом ошибки.
- **Не подходит ни одна перегрузка.** Проверьте, на чём вызывается метод. Выражения строки и группы применяются в разных местах. Для необязательного ключа сортировки нормализуйте undefined через `$.delay.fillNull(null).asc()`.
- **Перед запуском Effect остались требования.** Посмотрите окружение итогового Effect. Файловый источник и исполнитель могут требовать разных слоёв.

Проверка типов заметит опечатку в имени поля. Она не заметит, что опоздание измерено в секундах, а порог — в минутах. Сохраняйте содержательные имена и [проверяйте внешние данные](/foldy/ru/docs/validate-input.md). Попробуйте [переиспользовать преобразование](/foldy/ru/docs/reuse-transform.md) целиком.

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.Row`](/foldy/ru/docs/reference/frame/Frame.Row.md) · [`Frame.Error`](/foldy/ru/docs/reference/frame/Frame.Error.md) · [`Frame.Services`](/foldy/ru/docs/reference/frame/Frame.Services.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
