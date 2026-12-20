# Stats.correlationMatrix

`@foldy/stats` · function

Считает коэффициенты для всех пар на одной общей выборке. Задайте именованные измерения в `columns`. Литеральные имена становятся ключами по обеим осям.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.correlationMatrix(data, options)
data.pipe(Stats.correlationMatrix(options))
```

Результат `Analysis<Matrix<K, number | null>, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Matrix, type CorrelationMatrixOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const options: CorrelationMatrixOptions<Frame.Row<typeof data>, "a" | "b"> = {
  columns: $ => ({ a: $.x, b: $.y }),
}
const read = data.pipe(
  Stats.correlationMatrix(options),
  Effect.provide(Frame.local),
)
const result: Matrix<"a" | "b", number | null> = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.a.b))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Matrix, type CorrelationMatrixOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const options: CorrelationMatrixOptions<Frame.Row<typeof data>, "a" | "b"> = {
  columns: $ => ({ a: $.x, b: $.y }),
}
const read = Stats.correlationMatrix(data, options).pipe(
  Effect.provide(Frame.local),
)
const result: Matrix<"a" | "b", number | null> = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.a.b))
```

### Результат обоих вариантов

```json
-1
```

## Поведение

Коэффициент Пирсона по умолчанию измеряет линейную связь. Для Спирмена совпадающим значениям присваивают средние ранги. Коэффициент τ-b Кендалла сопоставляет согласованные и несогласованные пары с поправкой на совпадения.

Нужно не меньше двух полных строк. У константного столбца все элементы равны `null`, включая диагональ. Для оценки неопределённости одной пары используйте `Stats.correlation`.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object, const K extends string>(options: WithFields<CorrelationMatrixOptions<A, K>>): <E, R>(input: Frame<A, E, R>) => Analysis<Matrix<K, number | null>, E, R>
```

Перегрузка 2

```ts
<const C extends Measures>(options: SampleOptions & { readonly columns: C; readonly method?: CorrelationMethod; }): <E, R>(input: Frame<FieldRow<C[keyof C]>, E, R>) => Analysis<Matrix<keyof C & string, number | null>, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R, const K extends string>(input: Frame<A, E, R>, options: WithFields<CorrelationMatrixOptions<NoInfer<A>, K>>): Analysis<Matrix<K, number | null>, E, R>
```

### Типы из сигнатуры

```ts
type Measures = Readonly<Record<string, Focus<number | null>>>;
```

## См. также

- [Прослушивания и продажи](/foldy/ru/docs/correlation.md)

- [Что случилось на премьере?](/foldy/ru/docs/examples/stats/audience.md)

[`CorrelationMatrixOptions`](/foldy/ru/docs/reference/stats/CorrelationMatrixOptions.md) · [`Matrix`](/foldy/ru/docs/reference/stats/Matrix.md) · [`Stats.correlation`](/foldy/ru/docs/reference/stats/Stats.correlation.md) · [`Stats.covarianceMatrix`](/foldy/ru/docs/reference/stats/Stats.covarianceMatrix.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`WithFields`](/foldy/ru/docs/reference/stats/WithFields.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`CorrelationMethod`](/foldy/ru/docs/reference/stats/CorrelationMethod.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L172)
