# Frame.preview

`@foldy/frame` · function

Читает не более заданного числа строк в массив только для чтения. Лишние строки отбрасываются без ошибки переполнения.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.preview(plan, { rows: 5 })
plan.pipe(Frame.preview({ rows: 5 }))
```

Результат `Effect.Effect<ReadonlyArray<A>, E | Frame.Failure, R | Frame.Executor>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ n: 1 }, { n: 2 }])
const options: Frame.PreviewOptions = { rows: 1 }
const read = data.pipe(Frame.preview(options), Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ n: 1 }, { n: 2 }])
const options: Frame.PreviewOptions = { rows: 1 }
const read = Frame.preview(data, options).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Результат обоих вариантов

```json
[{"n":1}]
```

## Поведение

Поле `rows` обязательно. Допустимо неотрицательное целое число в безопасном диапазоне. Неверный предел даёт `Frame.InvalidPlan`. Ноль или пустой результат дают пустой массив. Более короткий результат возвращается как есть, включая пропуски.

Исполнение может остановиться до конца потока, оставив поздние данные без проверки. Сортировке и соединению может потребоваться полное чтение даже при нуле. Начало результата можно получить локально и в Polars. Для ограничения входа следующих шагов используйте `Frame.limit`.

## TypeScript

Перегрузка 1

```ts
(options: PreviewOptions): <A extends object, E, R>(self: Frame<A, E, R>) => Rows<A, E, R>
```

Перегрузка 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, options: PreviewOptions): Rows<A, E, R>
```

### Типы из сигнатуры

```ts
type Rows<A, E, R> = Result<ReadonlyArray<A>, E, R>;
```

```ts
type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>;
```

### Другие пути импорта

- `import type { preview } from "@foldy/frame/adapter"` · `typeof preview`

## См. также

- [Потоки и снимки](/foldy/ru/docs/streams-and-snapshots.md)

- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)
- [Ошибка в третьем чеке](/foldy/ru/docs/examples/frame/stream.md)
- [Составить план отчёта по Parquet](/foldy/ru/docs/examples/io/parquet.md)

[`Frame.PreviewOptions`](/foldy/ru/docs/reference/frame/Frame.PreviewOptions.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.limit`](/foldy/ru/docs/reference/frame/Frame.limit.md) · [`Frame.stream`](/foldy/ru/docs/reference/frame/Frame.stream.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/ru/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L47)
