# Stats.bootstrapMean

`@foldy/stats` · function

Оценивает процентильный интервал для среднего по строкам, выбирая целые кластеры. Если прибор отправил десять измерений, при каждом его выборе все десять попадают в выборку вместе.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.bootstrapMean(rows, options)
Stats.bootstrapMean(data, options)
data.pipe(Stats.bootstrapMean(options))
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type FrameBootstrapMeanResult, type FrameBootstrapMeanOptions, type Category,
} from "@foldy/stats"

const data = Frame.fromRows<{ a: Category, x: number }>([
  { a: true, x: 1 }, { a: true, x: 3 }, { a: false, x: 5 },
])
const options: FrameBootstrapMeanOptions<Frame.Row<typeof data>> = {
  value: $ => $.x, clusterBy: $ => $.a,
  resamples: 100, random: { seed: 3 },
}
const read = data.pipe(
  Stats.bootstrapMean(options),
  Effect.provide(Frame.local),
)
const result: FrameBootstrapMeanResult = await Effect.runPromise(read)
console.log(JSON.stringify(result))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type FrameBootstrapMeanResult, type FrameBootstrapMeanOptions, type Category,
} from "@foldy/stats"

const data = Frame.fromRows<{ a: Category, x: number }>([
  { a: true, x: 1 }, { a: true, x: 3 }, { a: false, x: 5 },
])
const options: FrameBootstrapMeanOptions<Frame.Row<typeof data>> = {
  value: $ => $.x, clusterBy: $ => $.a,
  resamples: 100, random: { seed: 3 },
}
const read = Stats.bootstrapMean(data, options).pipe(
  Effect.provide(Frame.local),
)
const result: FrameBootstrapMeanResult = await Effect.runPromise(read)
console.log(JSON.stringify(result))
```

### Результат обоих вариантов

```json
{"mean":3,"lower":2,"upper":5,"n":3,"dropped":0,"clusters":2}
```

## Поведение

Число извлечений в одной повторной выборке задаёт положительный `sampling.count`. По умолчанию оно равно числу разных кластеров, отбор идёт с возвращением. Повторов `resamples` по умолчанию 5000, допустимо от 1 до 4 294 967 295. Уровень `interval.confidence` лежит строго между 0 и 1, по умолчанию 0,95. Границы интервала вычисляются линейной интерполяцией процентилей.

Кластеры нумеруются в порядке первого появления. Для воспроизведения границ сохраните порядок строк, параметры и `random.seed`. У локального генератора xorshift32 ненулевое беззнаковое 32-битное начальное значение, по умолчанию 1. От сервиса Random в Effect он не зависит.

Для фрейма результат имеет тип `Analysis` со счётчиками выборки и обычным управлением пропусками. Для фрейма ключом кластера может быть строка, конечное число, логическое значение или bigint. Для массива используйте функции от строки с ключом типа string или number. Полученный Effect не требует исполнителя. В обоих случаях нужно хотя бы одно наблюдение. Ошибка настроек даёт `InvalidArgument`.

## TypeScript

Перегрузка 1

```ts
<I extends Input>(options: Options<I>): (input: I) => Output<I>
```

Перегрузка 2

```ts
<V extends Focus<number | null>, G extends Focus<Category | null>>(options: Omit<FrameBootstrapMeanOptions<object>, "value" | "clusterBy"> & { readonly value: V; readonly clusterBy: G; }): <I extends FieldInput<V, G>>(input: I) => Output<I>
```

Перегрузка 3

```ts
<Row extends object>(options: WithFields<BootstrapMeanOptions<Row>>): (rows: readonly Row[]) => Effect.Effect<BootstrapMeanResult, StatsError>
```

Перегрузка 4

```ts
<Row extends object>(rows: readonly Row[], options: WithFields<BootstrapMeanOptions<Row>>): Effect.Effect<BootstrapMeanResult, StatsError>
```

Перегрузка 5

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: WithFields<FrameBootstrapMeanOptions<NoInfer<A>>>): Analysis<FrameBootstrapMeanResult, E, R>
```

### Типы из сигнатуры

```ts
type Input = Frame<object, unknown, unknown> | readonly object[];
```

```ts
type Options<I extends Input> = I extends readonly (infer Row extends object)[] ? WithFields<BootstrapMeanOptions<Row>> : WithFields<FrameBootstrapMeanOptions<Frame.Row<I>>>;
```

```ts
type Output<I extends Input> = I extends Frame<object, infer E, infer R> ? Analysis<FrameBootstrapMeanResult, E, R> : Effect.Effect<BootstrapMeanResult, StatsError>;
```

```ts
type FieldInput<V extends Focus<number | null>, G extends Focus<Category | null>> = Frame<FieldRow<V | G>, unknown, unknown> | readonly (FieldRow<V | G> & Record<V["name"], number> & Record<G["name"], string | number>)[];
```

## См. также

- [Гистограммы, бутстреп и PCA](/foldy/ru/docs/resampling.md)

- [Сравнить цены пластинок в наличии](/foldy/ru/docs/examples/stats/offer-prices.md)
- [Можно ли положиться на акцию?](/foldy/ru/docs/examples/stats/weekly-interval.md)
- [Сверить четыре источника](/foldy/ru/docs/examples/stats/source-parity.md)

[`BootstrapMeanOptions`](/foldy/ru/docs/reference/stats/BootstrapMeanOptions.md) · [`FrameBootstrapMeanOptions`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanOptions.md) · [`FrameBootstrapMeanResult`](/foldy/ru/docs/reference/stats/FrameBootstrapMeanResult.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`WithFields`](/foldy/ru/docs/reference/stats/WithFields.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`BootstrapMeanResult`](/foldy/ru/docs/reference/stats/BootstrapMeanResult.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/bootstrap.ts#L251)
