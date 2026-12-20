# OlsFields

`@foldy/stats/adapter` · type

Параметры перегрузки МНК с полем отклика `V` и словарём признаков `P`. Имена полей ограничивают обучающие строки. Ключи словаря дают имена коэффициентам.

```ts
import type { OlsFields } from "@foldy/stats/adapter"
```

## TypeScript

```ts
type OlsFields<V, P> = Omit<OlsOptions<object, string>, "response" | "predictors"> & {
    readonly response: V;
    readonly predictors: P;
};
```

```ts
maxRows?: number
intercept?: boolean
confidence?: number
missing?: "fail" | "drop"
covariance?: "classical" | "HC3"
```

- [`OlsFields.missing`](/foldy/ru/docs/reference/stats/adapter/OlsFields/#member-missing) — По умолчанию до проверки остальных полей исключаются строки с `null` или `undefined` в выбранных столбцах. В режиме `fail` пропуск даёт ошибку. В оставшихся строках `NaN` и бесконечность дают `InvalidObservation`. По умолчанию `"drop"`.
- [`OlsFields.maxRows`](/foldy/ru/docs/reference/stats/adapter/OlsFields/#member-maxRows) — Неотрицательное безопасное целое. Ограничивает число входных строк до удаления пропусков. Без параметра лимита нет. Превышение даёт `Frame.OutputLimitExceeded`.
- [`OlsFields.predictors`](/foldy/ru/docs/reference/stats/adapter/OlsFields/#member-predictors) — Задайте имя каждому числовому предиктору. Сохраняйте эти имена при расчёте прогнозов.
- [`OlsFields.intercept`](/foldy/ru/docs/reference/stats/adapter/OlsFields/#member-intercept) — При `false` свободный член равен нулю. Тогда при нулевых признаках МНК предсказывает 0, логистическая регрессия — вероятность 0,5, пуассоновская — число, равное экспозиции (без неё 1). По умолчанию `true`.
- [`OlsFields.confidence`](/foldy/ru/docs/reference/stats/adapter/OlsFields/#member-confidence) — Уровень доверия строго между 0 и 1. По умолчанию `0.95`.
- [`OlsFields.response`](/foldy/ru/docs/reference/stats/adapter/OlsFields/#member-response) — Числовой отклик для каждой строки обучения.
- [`OlsFields.covariance`](/foldy/ru/docs/reference/stats/adapter/OlsFields/#member-covariance) — Вариант `HC3` учитывает неодинаковую дисперсию ошибок. Он меняет стандартные ошибки и сохраняет сами оценки коэффициентов. По умолчанию `"classical"`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { FieldReader, FieldRow, Focus, OlsFields } from "@foldy/stats/adapter"

const Row = Schema.Struct({ x: Schema.Number, y: Schema.Number })
const x = Frame.field(Row, "x") satisfies Focus<number>
const y = Frame.field(Row, "y") satisfies FieldReader<(fields: Frame.Fields<typeof Row.Type>) => Frame.Expr<number>>
type Input = FieldRow<typeof x | typeof y>
const options: OlsFields<typeof y, { size: typeof x }> = {
  response: y, predictors: { size: x },
}
const data = Frame.fromRows<Input>([
  { x: 1, y: 3 }, { x: 2, y: 4 }, { x: 3, y: 6 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols(options), Effect.provide(Frame.local),
))
console.log(JSON.stringify(fit.n))
```

Результат

```json
3
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Stats.ols`](/foldy/ru/docs/reference/stats/Stats.ols.md) · [`OlsOptions`](/foldy/ru/docs/reference/stats/OlsOptions.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L44)
