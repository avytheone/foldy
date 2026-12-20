# Stats.glm

`@foldy/stats` · function

Подбирает обобщённую линейную модель для бинарных событий или счётчиков. Литеральный тип `family` ограничивает тип отклика и последующие параметры прогнозирования.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.glm(data, options)
data.pipe(Stats.glm(options))
```

Результат `Analysis<GlmFit<A, K, F>, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type GlmFit, type GlmOptions, type GlmFamily } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const family = "poisson" satisfies GlmFamily
const options: GlmOptions<Row, "size", typeof family> = {
  family, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = data.pipe(
  Stats.glm(options),
  Effect.provide(Frame.local),
)
const result: GlmFit<Row, "size", typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify([result.family, result.n, result.hasExposure]))
```

### Прямой вызов

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type GlmFit, type GlmOptions, type GlmFamily } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const family = "poisson" satisfies GlmFamily
const options: GlmOptions<Row, "size", typeof family> = {
  family, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = Stats.glm(data, options).pipe(
  Effect.provide(Frame.local),
)
const result: GlmFit<Row, "size", typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify([result.family, result.n, result.hasExposure]))
```

### Результат обоих вариантов

```json
["poisson",4,false]
```

## Поведение

Для `"binomial"` используется логит и отклик true/false или 0/1. Для `"poisson"` — логарифмическая связь и неотрицательные безопасные целые счётчики. Только пуассоновская модель принимает положительную `exposure`. Её логарифм входит в формулу с фиксированным коэффициентом 1.

Задайте хотя бы один именованный признак и отклик. По умолчанию свободный член включён, доверительный уровень равен 0,95. Полных строк нужно больше, чем коэффициентов с учётом свободного члена. Линейно зависимые признаки дают `SingularDesign`. Недостаток строк даёт `InsufficientData`.

Итеративно взвешенный метод наименьших квадратов по умолчанию использует `maxIterations: 100` и `tolerance: 1e-10`. Задайте положительное безопасное целое число итераций и допуск строго между 0 и 1. При `NoConvergence` проверьте разделимость классов и масштабы признаков, прежде чем увеличивать число итераций.

При анализе выбранные столбцы собираются в памяти. Предел `maxRows` действует до удаления неполных строк. По умолчанию `missing: "drop"` исключает строку целиком за один пропуск. Для ошибки `InvalidObservation` выберите `"fail"`. Подробности в `SampleOptions` и `Analysis`.

## TypeScript

Перегрузка 1

```ts
<A extends object, const K extends string, F extends GlmFamily>(options: GlmInput<A, K, F>): <E, R>(input: Frame<A, E, R>) => Analysis<GlmFit<A, K, F>, E, R>
```

Перегрузка 2

```ts
<A extends object, E, R, const K extends string, F extends GlmFamily>(input: Frame<A, E, R>, options: GlmInput<NoInfer<A>, K, F>): Analysis<GlmFit<A, K, F>, E, R>
```

Перегрузка 3

```ts
<A extends object, const K extends string, F extends GlmFamily>(options: GlmArgument<A, K, F>): <E, R>(input: Frame<A, E, R>) => Analysis<GlmFit<A, K, F>, E, R>
```

Перегрузка 4

```ts
<F extends GlmFamily, V extends Focus<number | null | (NoInfer<F> extends "binomial" ? boolean : never)>, const P extends Measures, X extends Focus<number | null> = never>(options: GlmFields<F, V, P, X>): <A extends FieldRow<V | P[keyof P] | X>, E, R>(input: Frame<A, E, R>) => Analysis<GlmFit<A, keyof P & string, F>, E, R>
```

Перегрузка 5

```ts
<A extends object, E, R, const K extends string, F extends GlmFamily>(input: Frame<A, E, R>, options: GlmArgument<NoInfer<A>, K, F>): Analysis<GlmFit<A, K, F>, E, R>
```

### Типы из сигнатуры

```ts
type GlmInput<A extends object, K extends string, F extends GlmFamily = GlmFamily> = WithFields<ModelOptions<A, K>> & GlmSettings<F> & WithFields<Outcome<A>[F]>;
```

```ts
type GlmSettings<F extends GlmFamily> = {
    readonly family: F;
    readonly maxIterations?: number;
    readonly tolerance?: number;
};
```

```ts
type Outcome<A extends object> = {
    readonly binomial: {
        readonly family: "binomial";
        readonly response: Selector<A, number | boolean>;
        readonly exposure?: never;
    };
    readonly poisson: {
        readonly family: "poisson";
        readonly response: Selector<A, number>;
        readonly exposure?: Selector<A, number>;
    };
};
```

```ts
type GlmArgument<A extends object, K extends string, F extends GlmFamily> = GlmOptions<A, K, F> | WithFields<GlmOptions<A, K, F>>;
```

```ts
type Measures = Readonly<Record<string, Focus<number | null>>>;
```

```ts
type GlmFields<F extends GlmFamily, V, P, X> = Omit<ModelOptions<object, string>, "predictors"> & GlmSettings<F> & {
    readonly response: V;
    readonly predictors: P;
    readonly exposure?: [
        F
    ] extends [
        "poisson"
    ] ? X : never;
};
```

## См. также

- [Количество и вероятность](/foldy/ru/docs/generalized-models.md)

[`GlmOptions`](/foldy/ru/docs/reference/stats/GlmOptions.md) · [`GlmFamily`](/foldy/ru/docs/reference/stats/GlmFamily.md) · [`GlmFit`](/foldy/ru/docs/reference/stats/GlmFit.md) · [`Stats.Glm`](/foldy/ru/docs/reference/stats/Stats.Glm-model.md) · [`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md) · [`WithFields`](/foldy/ru/docs/reference/stats/WithFields.md) · [`ModelOptions`](/foldy/ru/docs/reference/stats/adapter/ModelOptions.md) · [`Selector`](/foldy/ru/docs/reference/stats/Selector.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L242)
