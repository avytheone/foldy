# Stats.describe

`@foldy/stats` · function

Описывает положение, разброс и форму распределения одной числовой величины. Прежде чем сравнивать две сводки, посмотрите на `n` и `dropped`.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.describe(data, options)
data.pipe(Stats.describe(options))
```

Результат `Analysis<Description, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Description, type DescribeOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: null }, { x: 5 }])
const settings: DescribeOptions = { ddof: 1 }
const read = data.pipe(
  Stats.describe({ value: $ => $.x, ...settings }),
  Effect.provide(Frame.local),
)
const result: Description = await Effect.runPromise(read)
console.log(JSON.stringify({ n: result.n, mean: result.mean, variance: result.variance }))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Description, type DescribeOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: null }, { x: 5 }])
const settings: DescribeOptions = { ddof: 1 }
const read = Stats.describe(data, { value: $ => $.x, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: Description = await Effect.runPromise(read)
console.log(JSON.stringify({ n: result.n, mean: result.mean, variance: result.variance }))
```

### Результат обоих вариантов

```json
{"n":2,"mean":3,"variance":8}
```

## Поведение

Параметр `ddof` — неотрицательное безопасное целое. Делитель равен `n - ddof`. Для выборочной оценки оставьте единицу по умолчанию. Чтобы описать всю наблюдаемую совокупность, задайте ноль.

Нужно хотя бы одно полное наблюдение. При `n <= ddof` среднее и квартили доступны, а дисперсия, стандартное отклонение и стандартная ошибка равны `null`. Квартили интерполируются между соседними значениями в отсортированном ряду.

Передайте `{ value: $ => $.x }`, `{ value: field, ddof: 0 }` или просто оптику числового поля. Тип строки селектора выводится из фрейма.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Argument<A, { readonly value: "number"; }, DescribeOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<Description, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; }>>(options: FieldOptions<{ readonly value: "number"; }, DescribeOptions, F>): <E, R>(input: Frame<FieldRow<F["value"]>, E, R>) => Analysis<Description, E, R>
```

Перегрузка 3

```ts
<const F extends Focus<number | null>>(field: F): <E, R>(input: Frame<FieldRow<F>, E, R>) => Analysis<Description, E, R>
```

Перегрузка 4

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Argument<NoInfer<A>, { readonly value: "number"; }, DescribeOptions>): Analysis<Description, E, R>
```

### Типы из сигнатуры

```ts
type Argument<A extends object, S extends Kinds, O> = Options<A, S, O> | Shorthand<S, O, FieldReader<Selector<A, number>>>;
```

```ts
type Kinds = Readonly<Record<string, keyof Values>>;
```

```ts
interface Values {
    number: number;
    boolean: boolean;
    category: Category;
    binary: number | boolean;
    count: number;
    positive: number;
    nonnegative: number;
    fraction: number;
}
```

```ts
type Options<A extends object, S extends Kinds, O> = Selectors<A, S> & SampleOptions & O;
```

```ts
type Selectors<A extends object, S extends Kinds> = {
    readonly [K in keyof S]: Column<A, Values[S[K]]>;
};
```

```ts
type Shorthand<S, O, F> = [
    { readonly value: "number"; },
    {}
] extends [
    S,
    O
] ? F : never;
```

```ts
type FieldRoles<S extends Kinds> = {
    readonly [K in keyof S]: Focus<Values[S[K]] | null>;
};
```

```ts
type FieldOptions<S, O, F> = F & SampleOptions & O & Record<Exclude<keyof F, keyof S | keyof SampleOptions | keyof O>, never>;
```

## См. также

- [Описать выборку с пропусками](/foldy/ru/docs/describe-sample.md)

- [Сравнить цены пластинок в наличии](/foldy/ru/docs/examples/stats/offer-prices.md)
- [Кабина на месте полки](/foldy/ru/docs/examples/stats/pilot.md)
- [Ограничить историю 70-м днём](/foldy/ru/docs/examples/forecast/week-11.md)

[`DescribeOptions`](/foldy/ru/docs/reference/stats/DescribeOptions.md) · [`Description`](/foldy/ru/docs/reference/stats/Description.md) · [`Stats.empirical`](/foldy/ru/docs/reference/stats/Stats.empirical.md) · [`Stats.histogram`](/foldy/ru/docs/reference/stats/Stats.histogram.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`FieldReader`](/foldy/ru/docs/reference/stats/adapter/FieldReader.md) · [`Selector`](/foldy/ru/docs/reference/stats/Selector.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/descriptive.ts#L31)
