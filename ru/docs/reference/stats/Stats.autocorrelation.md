# Stats.autocorrelation

`@foldy/stats` · function

Сортирует числовые ключи времени и считает автокорреляцию, частную автокорреляцию и накопленную статистику Льюнга — Бокса для каждого лага.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.autocorrelation(data, options)
data.pipe(Stats.autocorrelation(options))
```

Результат `Analysis<Autocorrelation, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Autocorrelation, type AutocorrelationOptions, type LagDiagnostic,
} from "@foldy/stats"

const data = Frame.fromRows([{ t: 1, y: 1 }, { t: 3, y: 3 }, { t: 2, y: 2 }])
const settings: AutocorrelationOptions = { lags: 1, modelDf: 1 }
const read = data.pipe(
  Stats.autocorrelation({ time: $ => $.t, value: $ => $.y, ...settings }),
  Effect.provide(Frame.local),
)
const result: Autocorrelation = await Effect.runPromise(read)
console.log(JSON.stringify(result.lags.map((d: LagDiagnostic) => [d.lag, d.acf, d.pValue])))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Autocorrelation, type AutocorrelationOptions, type LagDiagnostic,
} from "@foldy/stats"

const data = Frame.fromRows([{ t: 1, y: 1 }, { t: 3, y: 3 }, { t: 2, y: 2 }])
const settings: AutocorrelationOptions = { lags: 1, modelDf: 1 }
const read = Stats.autocorrelation(data, { time: $ => $.t, value: $ => $.y, ...settings }).pipe(
  Effect.provide(Frame.local),
)
const result: Autocorrelation = await Effect.runPromise(read)
console.log(JSON.stringify(result.lags.map((d: LagDiagnostic) => [d.lag, d.acf, d.pValue])))
```

### Результат обоих вариантов

```json
[[1,0,null]]
```

## Поведение

Собирает `time` и `value` в памяти через исполнитель фрейма. В обоих столбцах нужны полные конечные значения. Дубликаты времени, разрывы и пропуски дают `InvalidObservation`. Удаление периодов изменило бы смысл лага.

Задайте положительное целое `lags` меньше размера выборки. По умолчанию `step` равен 1, `modelDf` равен 0. Короткий ряд даёт `InsufficientData`, константный — `ConstantSample`. При неустойчивом расчёте частной корреляции возможна ошибка `NumericRange`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(options: Options<A, { readonly time: "number"; readonly value: "number"; }, AutocorrelationOptions>): <E, R>(input: Frame<A, E, R>) => Analysis<Autocorrelation, E, R>
```

Перегрузка 2

```ts
<const F extends FieldRoles<{ readonly time: "number"; readonly value: "number"; }>>(options: FieldOptions<{ readonly time: "number"; readonly value: "number"; }, AutocorrelationOptions, F>): <E, R>(input: Frame<FieldRow<F["time" | "value"]>, E, R>) => Analysis<Autocorrelation, E, R>
```

Перегрузка 3

```ts
<A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, { readonly time: "number"; readonly value: "number"; }, AutocorrelationOptions>): Analysis<Autocorrelation, E, R>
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

- [Найти смену, которая сильнее всего влияет на модель](/foldy/ru/docs/examples/stats/weekly-errors.md)
- [Найти недельный ритм в ошибках прогноза](/foldy/ru/docs/examples/forecast/changes.md)

[`AutocorrelationOptions`](/foldy/ru/docs/reference/stats/AutocorrelationOptions.md) · [`Autocorrelation`](/foldy/ru/docs/reference/stats/Autocorrelation.md) · [`LagDiagnostic`](/foldy/ru/docs/reference/stats/LagDiagnostic.md) · [`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L75)
