# Stats.olsInfluence

`@foldy/stats` · function

За один подбор МНК вычисляет построчную диагностику наблюдений, способных повлиять на линию регрессии. Укажите устойчивый уникальный `key`.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.olsInfluence(data, options)
data.pipe(Stats.olsInfluence(options))
```

Результат `Analysis<OlsInfluence<A, K, Id>, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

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

### Прямой вызов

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
const read = Stats.olsInfluence(data, options).pipe(
  Effect.provide(Frame.local),
)
const result: OlsInfluence<Row, "size", number> = await Effect.runPromise(read)
console.log(JSON.stringify(
  (await Effect.runPromise(Frame.collect(result.diagnostics).pipe(
    Effect.provide(Frame.local),
  ))).map((row: Influence<number>) => [row.key, Number(row.leverage.toFixed(1))])
))
```

### Результат обоих вариантов

```json
[[1,0.7],[2,0.3],[3,0.3],[4,0.7]]
```

## Поведение

Задайте хотя бы один именованный признак и отклик. По умолчанию свободный член включён, доверительный уровень равен 0,95. Полных строк нужно больше, чем коэффициентов с учётом свободного члена. Линейно зависимые признаки дают `SingularDesign`. Недостаток строк даёт `InsufficientData`.

Ключ участвует в обработке пропусков. Повторы ключей среди оставшихся строк дают `InvalidObservation`. Для чтения полученной диагностики используйте `Frame.local`, даже если обучение читало данные через другой исполнитель.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object, const K extends string, Id extends Category>(options: WithFields<InfluenceOptions<A, K, Id>>): <E, R>(input: Frame<A, E, R>) => Analysis<OlsInfluence<A, K, Id>, E, R>
```

Перегрузка 2

```ts
<V extends Focus<number | null>, const P extends Measures, I extends Focus<Category | null>>(options: OlsFields<V, P> & { readonly key: I; }): <A extends FieldRow<V | P[keyof P] | I>, E, R>(input: Frame<A, E, R>) => Analysis<OlsInfluence<A, keyof P & string, NonNullable<ReturnType<I["lens"]["get"]>>>, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R, const K extends string, Id extends Category>(input: Frame<A, E, R>, options: WithFields<InfluenceOptions<NoInfer<A>, K, Id>>): Analysis<OlsInfluence<A, K, Id>, E, R>
```

### Типы из сигнатуры

```ts
type Measures = Readonly<Record<string, Focus<number | null>>>;
```

## См. также

- [Какая неделя изменила прогноз?](/foldy/ru/docs/diagnostics.md)

- [Найти смену, которая сильнее всего влияет на модель](/foldy/ru/docs/examples/stats/weekly-errors.md)

[`InfluenceOptions`](/foldy/ru/docs/reference/stats/InfluenceOptions.md) · [`OlsInfluence`](/foldy/ru/docs/reference/stats/OlsInfluence.md) · [`Influence`](/foldy/ru/docs/reference/stats/Influence.md) · [`Stats.ols`](/foldy/ru/docs/reference/stats/Stats.ols.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`WithFields`](/foldy/ru/docs/reference/stats/WithFields.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`OlsFields`](/foldy/ru/docs/reference/stats/adapter/OlsFields.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/influence.ts#L36)
