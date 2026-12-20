# InfluenceOptions

`@foldy/stats` · type

Добавляет к параметрам МНК категориальный идентификатор наблюдения. Для последующего соединения с диагностикой выберите ключ, сохраняющийся после фильтрации и сортировки.

```ts
import type { InfluenceOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface InfluenceOptions<A extends object, K extends string, Id extends Category> extends OlsOptions<A, K> {
    readonly key: Selector<A, Id>;
}
```

```ts
response: Selector<A, number>
covariance?: "classical" | "HC3"
predictors: NumericColumns<A, K>
intercept?: boolean
confidence?: number
missing?: "fail" | "drop"
maxRows?: number
```

- [`InfluenceOptions.key`](/foldy/ru/docs/reference/stats/InfluenceOptions/#member-key) — Выберите уникальный ключ наблюдения, чтобы связать диагностику с исходной строкой.
- [`InfluenceOptions.missing`](/foldy/ru/docs/reference/stats/InfluenceOptions/#member-missing) — По умолчанию до проверки остальных полей исключаются строки с `null` или `undefined` в выбранных столбцах. В режиме `fail` пропуск даёт ошибку. В оставшихся строках `NaN` и бесконечность дают `InvalidObservation`. По умолчанию `"drop"`.
- [`InfluenceOptions.maxRows`](/foldy/ru/docs/reference/stats/InfluenceOptions/#member-maxRows) — Неотрицательное безопасное целое. Ограничивает число входных строк до удаления пропусков. Без параметра лимита нет. Превышение даёт `Frame.OutputLimitExceeded`.
- [`InfluenceOptions.predictors`](/foldy/ru/docs/reference/stats/InfluenceOptions/#member-predictors) — Задайте имя каждому числовому предиктору. Сохраняйте эти имена при расчёте прогнозов.
- [`InfluenceOptions.intercept`](/foldy/ru/docs/reference/stats/InfluenceOptions/#member-intercept) — При `false` свободный член равен нулю. Тогда при нулевых признаках МНК предсказывает 0, логистическая регрессия — вероятность 0,5, пуассоновская — число, равное экспозиции (без неё 1). По умолчанию `true`.
- [`InfluenceOptions.confidence`](/foldy/ru/docs/reference/stats/InfluenceOptions/#member-confidence) — Уровень доверия строго между 0 и 1. По умолчанию `0.95`.
- [`InfluenceOptions.response`](/foldy/ru/docs/reference/stats/InfluenceOptions/#member-response) — Числовой отклик для каждой строки обучения.
- [`InfluenceOptions.covariance`](/foldy/ru/docs/reference/stats/InfluenceOptions/#member-covariance) — Вариант `HC3` учитывает неодинаковую дисперсию ошибок. Он меняет стандартные ошибки и сохраняет сами оценки коэффициентов. По умолчанию `"classical"`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type OlsInfluence, type InfluenceOptions, type Influence,
} from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const options: InfluenceOptions<Row, "size", number> = {
  key: $ => $.x, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = data.pipe(
  Stats.olsInfluence(options),
  Effect.provide(Frame.local),
)
const result: OlsInfluence<Row, "size", number> = await Effect.runPromise(read)
console.log(JSON.stringify(
  (await Effect.runPromise(Frame.collect(result.diagnostics).pipe(
    Effect.provide(Frame.local),
  ))).map((row: Influence<number>) => [row.key, Number(row.leverage.toFixed(1))])
))
```

Результат

```json
[[1,0.7],[2,0.3],[3,0.3],[4,0.7]]
```

## См. также

- [Какая неделя изменила прогноз?](/foldy/ru/docs/diagnostics.md)

[`Stats.olsInfluence`](/foldy/ru/docs/reference/stats/Stats.olsInfluence.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`OlsOptions`](/foldy/ru/docs/reference/stats/OlsOptions.md) · [`Selector`](/foldy/ru/docs/reference/stats/Selector.md) · [`NumericColumns`](/foldy/ru/docs/reference/stats/NumericColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/influence.ts#L11)
