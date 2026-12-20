# Stats.kolmogorovSmirnov

`@foldy/stats` · function

Сравнивает эмпирическую функцию распределения `value` с заданным непрерывным `distribution`. Двусторонняя статистика равна наибольшему расстоянию между ними по вертикали.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.kolmogorovSmirnov(data, options)
data.pipe(Stats.kolmogorovSmirnov(options))
```

Результат `Analysis<KolmogorovSmirnovResult, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Distribution, Stats, type KolmogorovSmirnovOptions, type KolmogorovSmirnovResult,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: -1 }, { x: 0 }, { x: 1 }])
const read = Effect.gen(function* () {
  const law: KolmogorovSmirnovOptions = { distribution: yield* Distribution.normal() }
  return yield* Stats.kolmogorovSmirnov(data, { value: $ => $.x, ...law })
})
const result: KolmogorovSmirnovResult =
  await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([result.method, result.ties]))
```

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Distribution, Stats, type KolmogorovSmirnovOptions, type KolmogorovSmirnovResult,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: -1 }, { x: 0 }, { x: 1 }])
const read = Effect.gen(function* () {
  const law: KolmogorovSmirnovOptions = { distribution: yield* Distribution.normal() }
  return yield* data.pipe(Stats.kolmogorovSmirnov({ value: $ => $.x, ...law }))
})
const result: KolmogorovSmirnovResult =
  await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([result.method, result.ties]))
```

### Результат обоих вариантов

```json
["asymptotic",false]
```

## Поведение

Нужно хотя бы одно наблюдение. Асимптотическое p-значение предполагает заранее фиксированное распределение. При оценке его параметров на тех же строках или совпадениях значений обычная калибровка нарушается.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Options<A, { readonly value: "number"; }, KolmogorovSmirnovOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<KolmogorovSmirnovResult, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly value: "number"; }>>(options: FieldOptions<{ readonly value: "number"; }, KolmogorovSmirnovOptions, F>): <E, R>(input: Frame<FieldRow<F["value"]>, E, R>) => Analysis<KolmogorovSmirnovResult, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly value: "number"; }, KolmogorovSmirnovOptions>): Analysis<KolmogorovSmirnovResult, E, R>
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

- [Какая неделя изменила прогноз?](/foldy/ru/docs/diagnostics.md)

[`KolmogorovSmirnovOptions`](/foldy/ru/docs/reference/stats/KolmogorovSmirnovOptions.md) · [`KolmogorovSmirnovResult`](/foldy/ru/docs/reference/stats/KolmogorovSmirnovResult.md) · [`Stats.empirical`](/foldy/ru/docs/reference/stats/Stats.empirical.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L33)
