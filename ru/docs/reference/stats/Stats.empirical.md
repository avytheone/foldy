# Stats.empirical

`@foldy/stats` · function

Сохраняет отсортированную выборку для многократных запросов вероятности и наблюдаемых квантилей без выбора семейства распределений.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.empirical(data, options)
data.pipe(Stats.empirical(options))
```

Результат `Analysis<EmpiricalDistribution, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type EmpiricalDistribution } from "@foldy/stats"

const data = Frame.fromRows([{ x: 2 }, { x: 8 }])
const read = data.pipe(
  Stats.empirical({ value: $ => $.x }),
  Effect.provide(Frame.local),
)
const result: EmpiricalDistribution = await Effect.runPromise(read)
console.log(JSON.stringify([result.cdf(2), result.survival(2), await Effect.runPromise(result.quantile(0.5))]))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type EmpiricalDistribution } from "@foldy/stats"

const data = Frame.fromRows([{ x: 2 }, { x: 8 }])
const read = Stats.empirical(data, { value: $ => $.x }).pipe(
  Effect.provide(Frame.local),
)
const result: EmpiricalDistribution = await Effect.runPromise(read)
console.log(JSON.stringify([result.cdf(2), result.survival(2), await Effect.runPromise(result.quantile(0.5))]))
```

### Результат обоих вариантов

```json
[0.5,0.5,2]
```

## Поведение

Достаточно одного полного наблюдения. Для [2, 8] вызов `quantile(0.5)` даёт 2. Интерполяция в `Stats.describe` на тех же данных даёт медиану 5.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Argument<A, { readonly value: "number"; }, unknown>): <E, R>(input: Frame<A, E, R>) => Analysis<EmpiricalDistribution, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; }>>(options: FieldOptions<{ readonly value: "number"; }, unknown, F>): <E, R>(input: Frame<FieldRow<F["value"]>, E, R>) => Analysis<EmpiricalDistribution, E, R>
```

Перегрузка 3

```ts
<const F extends Focus<number | null>>(field: F): <E, R>(input: Frame<FieldRow<F>, E, R>) => Analysis<EmpiricalDistribution, E, R>
```

Перегрузка 4

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Argument<NoInfer<A>, { readonly value: "number"; }, unknown>): Analysis<EmpiricalDistribution, E, R>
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

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

- [Хватит ли восьми копий?](/foldy/ru/docs/examples/stats/stock-risk.md)

[`EmpiricalDistribution`](/foldy/ru/docs/reference/stats/EmpiricalDistribution.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`FieldReader`](/foldy/ru/docs/reference/stats/adapter/FieldReader.md) · [`Selector`](/foldy/ru/docs/reference/stats/Selector.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/descriptive.ts#L61)
