# Stats.tTest

`@foldy/stats` · function

Сравнивает среднее одного числового `value` с заданным ориентиром. Нужно минимум два независимых полных наблюдения. Оценка равна наблюдаемому среднему.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.tTest(data, options)
data.pipe(Stats.tTest(options))
```

Результат `Analysis<TTestResult, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type TTestResult, type TTestOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
const settings: TTestOptions = { nullValue: 2, alternative: "greater" }
const read = data.pipe(
  Stats.tTest({ value: $ => $.x, ...settings }),
  Effect.provide(Frame.local),
)
const result: TTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.estimate, result.pValue, result.confidenceInterval.upper]))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type TTestResult, type TTestOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1 }, { x: 2 }, { x: 3 }])
const settings: TTestOptions = { nullValue: 2, alternative: "greater" }
const read = Stats.tTest(data, { value: $ => $.x, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: TTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.estimate, result.pValue, result.confidenceInterval.upper]))
```

### Результат обоих вариантов

```json
[2,0.5,null]
```

## Поведение

Конечное значение `nullValue` по умолчанию равно нулю. Уровень `confidence` по умолчанию 0,95 и лежит строго между 0 и 1. Нулевая стандартная ошибка даёт `ConstantSample`.

До просмотра результата выберите `alternative` — `"two-sided"` по умолчанию, `"less"` или `"greater"`. Для разностей `greater` относится к `x - y` или к результату вычитания среднего группы false из среднего группы true. При вычислении корреляции перестановка переменных сохраняет знак.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Argument<A, { readonly value: "number"; }, TTestOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<TTestResult, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; }>>(options: FieldOptions<{ readonly value: "number"; }, TTestOptions, F>): <E, R>(input: Frame<FieldRow<F["value"]>, E, R>) => Analysis<TTestResult, E, R>
```

Перегрузка 3

```ts
<const F extends Focus<number | null>>(field: F): <E, R>(input: Frame<FieldRow<F>, E, R>) => Analysis<TTestResult, E, R>
```

Перегрузка 4

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Argument<NoInfer<A>, { readonly value: "number"; }, TTestOptions>): Analysis<TTestResult, E, R>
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

- [Достаточен ли прирост?](/foldy/ru/docs/mean-tests.md)

[`TTestOptions`](/foldy/ru/docs/reference/stats/TTestOptions.md) · [`TTestResult`](/foldy/ru/docs/reference/stats/TTestResult.md) · [`Stats.pairedTTest`](/foldy/ru/docs/reference/stats/Stats.pairedTTest.md) · [`Stats.independentTTest`](/foldy/ru/docs/reference/stats/Stats.independentTTest.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`FieldReader`](/foldy/ru/docs/reference/stats/adapter/FieldReader.md) · [`Selector`](/foldy/ru/docs/reference/stats/Selector.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L58)
