# Stats.ols

`@foldy/stats` · function

Подбирает линейную регрессию методом наименьших квадратов для одного числового отклика. Ключи `predictors` становятся именами коэффициентов. Для версионируемого объявления с кодеком используйте `Stats.Ols`.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.ols(data, options)
data.pipe(Stats.ols(options))
```

Результат `Analysis<OlsFit<A, K>, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type OlsFit, type OlsOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const options: OlsOptions<Row, "size"> = { response: $ => $.y, predictors: $ => ({ size: $.x }) }
const read = data.pipe(
  Stats.ols(options),
  Effect.provide(Frame.local),
)
const result: OlsFit<Row, "size"> = await Effect.runPromise(read)
console.log(JSON.stringify(Number(result.coefficients.size.estimate.toFixed(2))))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type OlsFit, type OlsOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const options: OlsOptions<Row, "size"> = { response: $ => $.y, predictors: $ => ({ size: $.x }) }
const read = Stats.ols(data, options).pipe(
  Effect.provide(Frame.local),
)
const result: OlsFit<Row, "size"> = await Effect.runPromise(read)
console.log(JSON.stringify(Number(result.coefficients.size.estimate.toFixed(2))))
```

### Результат обоих вариантов

```json
2
```

## Поведение

Задайте хотя бы один именованный признак и отклик. По умолчанию свободный член включён, доверительный уровень равен 0,95. Полных строк нужно больше, чем коэффициентов с учётом свободного члена. Линейно зависимые признаки дают `SingularDesign`. Недостаток строк даёт `InsufficientData`.

По умолчанию `covariance` равна `"classical"`. Вариант `"HC3"` даёт стандартные ошибки, устойчивые к неодинаковой дисперсии остатков. Точечные оценки сохраняются, вывод меняется. При рычаге наблюдения, близком к 1, HC3 может быть неопределена.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object, const K extends string>(options: WithFields<OlsOptions<A, K>>): <E, R>(input: Frame<A, E, R>) => Analysis<OlsFit<A, K>, E, R>
```

Перегрузка 2

```ts
<V extends Focus<number | null>, const P extends Measures>(options: OlsFields<V, P>): <A extends FieldRow<V | P[keyof P]>, E, R>(input: Frame<A, E, R>) => Analysis<OlsFit<A, keyof P & string>, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R, const K extends string>(input: Frame<A, E, R>, options: WithFields<OlsOptions<NoInfer<A>, K>>): Analysis<OlsFit<A, K>, E, R>
```

### Типы из сигнатуры

```ts
type Measures = Readonly<Record<string, Focus<number | null>>>;
```

## См. также

- [Прогноз продаж](/foldy/ru/docs/regression.md)

[`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md) · [`OlsOptions`](/foldy/ru/docs/reference/stats/OlsOptions.md) · [`OlsFit`](/foldy/ru/docs/reference/stats/OlsFit.md) · [`Stats.predict`](/foldy/ru/docs/reference/stats/Stats.predict.md) · [`Stats.olsInfluence`](/foldy/ru/docs/reference/stats/Stats.olsInfluence.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`WithFields`](/foldy/ru/docs/reference/stats/WithFields.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`OlsFields`](/foldy/ru/docs/reference/stats/adapter/OlsFields.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L227)
