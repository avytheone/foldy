# Frame.collect

`@foldy/frame` · function

Создаёт программу Effect, которая читает весь результат в массив только для чтения. Задайте `maxRows`, чтобы отклонить слишком большой результат.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.collect(plan)
Frame.collect(plan, { maxRows: 100 })
plan.pipe(Frame.collect({ maxRows: 100 }))
plan.pipe(Frame.collect)
```

Результат `Effect.Effect<ReadonlyArray<A>, E | Frame.Failure, R | Frame.Executor>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ id: 1 }, { id: 2 }])
const read = (options: Frame.CollectOptions) =>
  Frame.collect(plan, options).pipe(
    Effect.catchTag("OutputLimitExceeded", (e: Frame.OutputLimitExceeded) =>
      Effect.succeed({ overflow: e.maxRows })),
  )
const both = Effect.all([read({ maxRows: 2 }), read({ maxRows: 1 })])
const results = await Effect.runPromise(
  both.pipe(Effect.provide(Frame.local)),
)
console.log(JSON.stringify(results))
```

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ id: 1 }, { id: 2 }])
const read = (options: Frame.CollectOptions) =>
  plan.pipe(
    Frame.collect(options),
    Effect.catchTag("OutputLimitExceeded", (e: Frame.OutputLimitExceeded) =>
      Effect.succeed({ overflow: e.maxRows })),
  )
const both = Effect.all([read({ maxRows: 2 }), read({ maxRows: 1 })])
const results = await Effect.runPromise(
  both.pipe(Effect.provide(Frame.local)),
)
console.log(JSON.stringify(results))
```

### Результат обоих вариантов

```json
[[{"id":1},{"id":2}],{"overflow":1}]
```

## От плана к Effect

Для `Frame<A, E, R>` тип успешного результата — `ReadonlyArray<A>`. Пустой результат даёт `[]`. Наличие `null` и `undefined` не отбрасывает строки или поля. Если строки с пропусками нужно исключить, примените `Frame.requireValues` до чтения.

Сам вызов `collect` не читает данные. При запуске Effect исполнитель проверит план и выполнит чтение. В канале ошибок остаются `E` источника и добавляется `Frame.Failure` (в сигнатуре — `FrameError`). Предоставьте сервисы `R` и исполнитель. Для массивов, Effect и потоков подходит `Frame.local`, для поддерживаемых планов Parquet — `Polars.layerReadOnly`. Для чтения пути через `Source.csv` также нужна файловая система.

## Ограничить размер или взять начало?

Без `maxRows` Foldy не задаёт верхней границы числа строк. Разрешено неотрицательное целое в безопасном диапазоне JavaScript, в том числе ноль. Неверная граница даёт `Frame.InvalidPlan`. Ровно `maxRows` строк допустимы. Ещё одна выходная строка приводит к `Frame.OutputLimitExceeded` с указанным пределом. Частичный массив не возвращается. В примере обработчик превращает ошибку в объект с признаком переполнения.

`Frame.preview(plan, { rows: 2 })` запрашивает начало результата. `Frame.limit(2)` изменяет вход последующих операций. Ограничение у collect проверяет выход и может потребовать чтения дальше. Ошибка в третьей записи данных CSV может прервать чтение с пределом две строки ещё до обнаружения переполнения. Сортировке и соединению может потребоваться весь вход.

## Повторное чтение

Повторный запуск того же Effect может прочитать источник заново. С `Frame.local` можно закончить оба расчёта внутри `Frame.withMaterialized` и прочитать источник один раз. Polars не поддерживает эту операцию. Массив только для чтения защищён на уровне типов. Считайте исходные объекты неизменяемыми.

## TypeScript

```ts
<Args extends CollectArgs>(...args: Args): Collected<Args>
```

### Типы из сигнатуры

```ts
type CollectArgs = [
    self: Frame<object, unknown, unknown>,
    options?: CollectOptions
] | [
    options?: CollectOptions
];
```

```ts
type Collected<Args extends CollectArgs> = Args[0] extends Frame<infer A, infer E, infer R> ? Rows<A, E, R> : <A extends object, E, R>(self: Frame<A, E, R>) => Rows<A, E, R>;
```

```ts
type Rows<A, E, R> = Result<ReadonlyArray<A>, E, R>;
```

```ts
type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>;
```

### Другие пути импорта

- `import type { collect } from "@foldy/frame/adapter"` · `typeof collect`

## См. также

- [Обработать большой вход по частям](/foldy/ru/docs/large-inputs.md)

- [Что заканчивается на полке?](/foldy/ru/docs/examples/frame/shelf.md)
- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Найти пропущенную цену](/foldy/ru/docs/examples/frame/join.md)

[`Frame.CollectOptions`](/foldy/ru/docs/reference/frame/Frame.CollectOptions.md) · [`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md) · [`Frame.limit`](/foldy/ru/docs/reference/frame/Frame.limit.md) · [`Frame.stream`](/foldy/ru/docs/reference/frame/Frame.stream.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.OutputLimitExceeded`](/foldy/ru/docs/reference/frame/Frame.OutputLimitExceeded.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L36)
