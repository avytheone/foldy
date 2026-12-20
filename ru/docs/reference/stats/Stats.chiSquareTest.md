# Stats.chiSquareTest

`@foldy/stats` · function

Проверяет независимость категориальных измерений `row` и `column` по критерию χ² Пирсона. Для каждого нужно хотя бы две наблюдаемые категории.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.chiSquareTest(data, options)
data.pipe(Stats.chiSquareTest(options))
```

Результат `Analysis<ChiSquareResult, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type ChiSquareResult, type ChiSquareOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: ChiSquareOptions = { maxCells: 4 }
const read = data.pipe(
  Stats.chiSquareTest({ row: $ => $.a, column: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: ChiSquareResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, result.minExpected]))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type ChiSquareResult, type ChiSquareOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: ChiSquareOptions = { maxCells: 4 }
const read = Stats.chiSquareTest(data, { row: $ => $.a, column: $ => $.b, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: ChiSquareResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, result.minExpected]))
```

### Результат обоих вариантов

```json
[1,1.5]
```

## Поведение

Предел `maxCells` — положительное безопасное целое, по умолчанию 1 000 000. До выделения памяти проверяется произведение чисел категорий. Поправка Йейтса на непрерывность (`correction: true`) доступна лишь для таблиц 2 × 2 и по умолчанию выключена. Нарушения дают `InvalidArgument`.

Изучите `minExpected`. При малых ожидаемых частотах асимптотическое приближение может быть неточным. Для редких логических исходов рассмотрите `Stats.fisherExact`.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Options<A, { readonly row: "category"; readonly column: "category"; }, ChiSquareOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<ChiSquareResult, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly row: "category"; readonly column: "category"; }>>(options: FieldOptions<{ readonly row: "category"; readonly column: "category"; }, ChiSquareOptions, F>): <E, R>(input: Frame<FieldRow<F["row" | "column"]>, E, R>) => Analysis<ChiSquareResult, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly row: "category"; readonly column: "category"; }, ChiSquareOptions>): Analysis<ChiSquareResult, E, R>
```

У общего типа есть неприменимая форма `field: never`. Передавайте настройки.

### Типы из сигнатуры

```ts
type Options<A extends object, S extends Kinds, O> = Selectors<A, S> & SampleOptions & O;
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
type Selectors<A extends object, S extends Kinds> = {
    readonly [K in keyof S]: Column<A, Values[S[K]]>;
};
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

- [Приглашения и покупки](/foldy/ru/docs/proportions.md)

- [Пригласить посетителя послушать пластинку](/foldy/ru/docs/examples/stats/invitations.md)

[`ChiSquareOptions`](/foldy/ru/docs/reference/stats/ChiSquareOptions.md) · [`ChiSquareResult`](/foldy/ru/docs/reference/stats/ChiSquareResult.md) · [`Stats.fisherExact`](/foldy/ru/docs/reference/stats/Stats.fisherExact.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L125)
