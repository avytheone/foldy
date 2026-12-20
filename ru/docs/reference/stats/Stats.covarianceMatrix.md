# Stats.covarianceMatrix

`@foldy/stats` · function

Считает матрицу ковариаций в исходных единицах измерения. По диагонали стоят дисперсии.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.covarianceMatrix(data, options)
data.pipe(Stats.covarianceMatrix(options))
```

Результат `Analysis<Matrix<K, number>, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type CovarianceMatrixOptions, type NumericColumns } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
type Row = Frame.Row<typeof data>
const columns: NumericColumns<Row, "a" | "b"> = $ => ({ a: $.x, b: $.y })
const options: CovarianceMatrixOptions<Row, "a" | "b"> = { columns, ddof: 1 }
const read = data.pipe(
  Stats.covarianceMatrix(options),
  Effect.provide(Frame.local),
)
const result = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.a.b))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type CovarianceMatrixOptions, type NumericColumns } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
type Row = Frame.Row<typeof data>
const columns: NumericColumns<Row, "a" | "b"> = $ => ({ a: $.x, b: $.y })
const options: CovarianceMatrixOptions<Row, "a" | "b"> = { columns, ddof: 1 }
const read = Stats.covarianceMatrix(data, options).pipe(
  Effect.provide(Frame.local),
)
const result = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.a.b))
```

### Результат обоих вариантов

```json
-2
```

## Поведение

Параметр `ddof` — неотрицательное безопасное целое. Делитель равен `n - ddof`. Для выборочной оценки оставьте единицу по умолчанию. Чтобы описать всю наблюдаемую совокупность, задайте ноль.

Число полных строк должно быть строго больше `ddof`, иначе анализ завершается с `InsufficientData`. Ковариация с постоянным столбцом равна нулю.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object, const K extends string>(options: WithFields<CovarianceMatrixOptions<A, K>>): <E, R>(input: Frame<A, E, R>) => Analysis<Matrix<K, number>, E, R>
```

Перегрузка 2

```ts
<const C extends Measures>(options: SampleOptions & { readonly columns: C; readonly ddof?: number; }): <E, R>(input: Frame<FieldRow<C[keyof C]>, E, R>) => Analysis<Matrix<keyof C & string, number>, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R, const K extends string>(input: Frame<A, E, R>, options: WithFields<CovarianceMatrixOptions<NoInfer<A>, K>>): Analysis<Matrix<K, number>, E, R>
```

### Типы из сигнатуры

```ts
type Measures = Readonly<Record<string, Focus<number | null>>>;
```

## См. также

- [Прослушивания и продажи](/foldy/ru/docs/correlation.md)

[`CovarianceMatrixOptions`](/foldy/ru/docs/reference/stats/CovarianceMatrixOptions.md) · [`Matrix`](/foldy/ru/docs/reference/stats/Matrix.md) · [`Stats.correlationMatrix`](/foldy/ru/docs/reference/stats/Stats.correlationMatrix.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`WithFields`](/foldy/ru/docs/reference/stats/WithFields.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L200)
