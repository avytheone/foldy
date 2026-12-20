# SampleOptions

`@foldy/stats` · type

Управляет обработкой пропусков и ограничением числа входных строк при анализе фрейма.

```ts
import type { SampleOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface SampleOptions {
    readonly missing?: "drop" | "fail";
    readonly maxRows?: number;
}
```

- [`SampleOptions.missing`](/foldy/ru/docs/reference/stats/SampleOptions/#member-missing) — По умолчанию до проверки остальных полей исключаются строки с `null` или `undefined` в выбранных столбцах. В режиме `fail` пропуск даёт ошибку. В оставшихся строках `NaN` и бесконечность дают `InvalidObservation`. По умолчанию `"drop"`.
- [`SampleOptions.maxRows`](/foldy/ru/docs/reference/stats/SampleOptions/#member-maxRows) — Неотрицательное безопасное целое. Ограничивает число входных строк до удаления пропусков. Без параметра лимита нет. Превышение даёт `Frame.OutputLimitExceeded`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Analysis, type Description, type Selector, type SampleOptions, type SampleSize,
} from "@foldy/stats"

type Row = { x: number | null }
const value: Selector<Row, number> = $ => $.x
const options: SampleOptions = { missing: "drop", maxRows: 2 }
const data = Frame.fromRows<Row>([{ x: 1 }, { x: null }])
const read: Analysis<Description, never, never> =
  Stats.describe(data, { value, ...options })
const { n, dropped }: SampleSize = await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify({ n, dropped }))
```

Результат

```json
{"n":1,"dropped":1}
```

## Поведение

Учитываются только выбранные ячейки. При отсутствии поля, `null` или `undefined` режим `"drop"` исключает наблюдение из всех выбранных столбцов. При `"fail"` проверка остановится на первом некорректном элементе после сбора проекции. Ошибка чтения или превышение лимита строк могут возникнуть раньше. Ноль считается наблюдением. Неконечное участвующее число недопустимо в обоих режимах.

Без `maxRows` верхней границы нет. Допустимы неотрицательные безопасные целые числа. Лишняя строка проекции даёт `Frame.OutputLimitExceeded` до исключения пропусков. Для намеренного ограничения выборки примените фильтр или лимит к фрейму.

## См. также

- [Справочник по статистике](/foldy/ru/docs/stats-api.md)

[`SampleSize`](/foldy/ru/docs/reference/stats/SampleSize.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Frame.OutputLimitExceeded`](/foldy/ru/docs/reference/frame/Frame.OutputLimitExceeded.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L8)
