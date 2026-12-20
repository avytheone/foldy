# Stats.jarqueBera

`@foldy/stats` · function

Проверяет отклонение асимметрии и эксцесса `value` от ориентиров нормального распределения. Нужны хотя бы четыре полных наблюдения с ненулевым разбросом.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.jarqueBera(data, options)
data.pipe(Stats.jarqueBera(options))
```

Результат `Analysis<JarqueBeraResult, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type JarqueBeraResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = data.pipe(
  Stats.jarqueBera({ value: $ => $.x }),
  Effect.provide(Frame.local),
)
const result: JarqueBeraResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.n, Number(result.skewness.toFixed(2))]))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type JarqueBeraResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = Stats.jarqueBera(data, { value: $ => $.x }).pipe(
  Effect.provide(Frame.local),
)
const result: JarqueBeraResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.n, Number(result.skewness.toFixed(2))]))
```

### Результат обоих вариантов

```json
[4,0]
```

## Поведение

Константная выборка даёт `ConstantSample`. P-значение получено асимптотически. Посмотрите и на график, разные формы распределений могут давать похожие моменты.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Argument<A, { readonly value: "number"; }, unknown>): <E, R>(input: Frame<A, E, R>) => Analysis<JarqueBeraResult, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; }>>(options: FieldOptions<{ readonly value: "number"; }, unknown, F>): <E, R>(input: Frame<FieldRow<F["value"]>, E, R>) => Analysis<JarqueBeraResult, E, R>
```

Перегрузка 3

```ts
<const F extends Focus<number | null>>(field: F): <E, R>(input: Frame<FieldRow<F>, E, R>) => Analysis<JarqueBeraResult, E, R>
```

Перегрузка 4

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Argument<NoInfer<A>, { readonly value: "number"; }, unknown>): Analysis<JarqueBeraResult, E, R>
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

- [Какая неделя изменила прогноз?](/foldy/ru/docs/diagnostics.md)

[`JarqueBeraResult`](/foldy/ru/docs/reference/stats/JarqueBeraResult.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Stats.kolmogorovSmirnov`](/foldy/ru/docs/reference/stats/Stats.kolmogorovSmirnov.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`FieldReader`](/foldy/ru/docs/reference/stats/adapter/FieldReader.md) · [`Selector`](/foldy/ru/docs/reference/stats/Selector.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/groups.ts#L51)
