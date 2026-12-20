# Stats.pairedTTest

`@foldy/stats` · function

Проверяет среднее разностей `x - y` внутри строки. Поместите оба измерения одного объекта в одну строку. Нужны хотя бы две полные пары.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.pairedTTest(data, options)
data.pipe(Stats.pairedTTest(options))
```

Результат `Analysis<TTestResult, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"

const Pair = Schema.Struct({
  after: Schema.Number, before: Schema.NullOr(Schema.Number),
}).pipe(Selection.withOptics)
const data = Frame.fromRows([
  { after: 4, before: 1 }, { after: 5, before: 4 },
  { after: 2, before: 2 }, { after: 3, before: null },
], { schema: Pair })
const read = data.pipe(
  Stats.pairedTTest({ x: Pair.optic("after"), y: Pair.optic("before") }),
  Effect.provide(Frame.local),
)
const { n, dropped, estimate, pValue } = await Effect.runPromise(read)
console.log(JSON.stringify({ n, dropped, estimate: estimate.toFixed(3), p: pValue.toFixed(3) }))
```

### Прямой вызов

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"

const Pair = Schema.Struct({
  after: Schema.Number, before: Schema.NullOr(Schema.Number),
}).pipe(Selection.withOptics)
const data = Frame.fromRows([
  { after: 4, before: 1 }, { after: 5, before: 4 },
  { after: 2, before: 2 }, { after: 3, before: null },
], { schema: Pair })
const read = Stats.pairedTTest(data, { x: Pair.optic("after"), y: Pair.optic("before") }).pipe(
  Effect.provide(Frame.local),
)
const { n, dropped, estimate, pValue } = await Effect.runPromise(read)
console.log(JSON.stringify({ n, dropped, estimate: estimate.toFixed(3), p: pValue.toFixed(3) }))
```

### Результат обоих вариантов

```json
{"n":3,"dropped":1,"estimate":"1.333","p":"0.270"}
```

## Поведение

По умолчанию пропуск измерения исключает пару целиком. Постоянные разности дают нулевую стандартную ошибку, даже если оба столбца меняются.

Конечное значение `nullValue` по умолчанию равно нулю. Уровень `confidence` по умолчанию 0,95 и лежит строго между 0 и 1. Нулевая стандартная ошибка даёт `ConstantSample`.

До просмотра результата выберите `alternative` — `"two-sided"` по умолчанию, `"less"` или `"greater"`. Для разностей `greater` относится к `x - y` или к результату вычитания среднего группы false из среднего группы true. При вычислении корреляции перестановка переменных сохраняет знак.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Options<A, { readonly x: "number"; readonly y: "number"; }, TTestOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<TTestResult, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly x: "number"; readonly y: "number"; }>>(options: FieldOptions<{ readonly x: "number"; readonly y: "number"; }, TTestOptions, F>): <E, R>(input: Frame<FieldRow<F["x" | "y"]>, E, R>) => Analysis<TTestResult, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly x: "number"; readonly y: "number"; }, TTestOptions>): Analysis<TTestResult, E, R>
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

- [Достаточен ли прирост?](/foldy/ru/docs/mean-tests.md)

- [Окупается ли кабина?](/foldy/ru/docs/examples/stats/paired-sales.md)

[`TTestOptions`](/foldy/ru/docs/reference/stats/TTestOptions.md) · [`TTestResult`](/foldy/ru/docs/reference/stats/TTestResult.md) · [`Stats.wilcoxon`](/foldy/ru/docs/reference/stats/Stats.wilcoxon.md) · [`Stats.independentTTest`](/foldy/ru/docs/reference/stats/Stats.independentTTest.md) · [`Selection.withOptics`](/foldy/ru/docs/reference/frame/selection/Selection.withOptics.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L63)
