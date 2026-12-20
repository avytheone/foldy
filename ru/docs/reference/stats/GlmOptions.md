# GlmOptions

`@foldy/stats` · type

Поле `family` задаёт область значений отклика, функцию связи и возможность указать экспозицию. По умолчанию в модели есть свободный член.

```ts
import type { GlmOptions } from "@foldy/stats"
```

## TypeScript

```ts
type GlmOptions<A extends object, K extends string, F extends GlmFamily = GlmFamily> = ModelOptions<A, K> & GlmSettings<F> & Outcome<A>[F];
```

```ts
predictors: NumericColumns<A, K>
intercept?: boolean
confidence?: number
missing?: "fail" | "drop"
maxRows?: number
family: F
maxIterations?: number
tolerance?: number
response: Selector<A, number | boolean> | Selector<A, number>
exposure?: Selector<A, number>
```

- [`GlmOptions.missing`](/foldy/ru/docs/reference/stats/GlmOptions/#member-missing) — По умолчанию до проверки остальных полей исключаются строки с `null` или `undefined` в выбранных столбцах. В режиме `fail` пропуск даёт ошибку. В оставшихся строках `NaN` и бесконечность дают `InvalidObservation`. По умолчанию `"drop"`.
- [`GlmOptions.maxRows`](/foldy/ru/docs/reference/stats/GlmOptions/#member-maxRows) — Неотрицательное безопасное целое. Ограничивает число входных строк до удаления пропусков. Без параметра лимита нет. Превышение даёт `Frame.OutputLimitExceeded`.
- [`GlmOptions.predictors`](/foldy/ru/docs/reference/stats/GlmOptions/#member-predictors) — Задайте имя каждому числовому предиктору. Сохраняйте эти имена при расчёте прогнозов.
- [`GlmOptions.intercept`](/foldy/ru/docs/reference/stats/GlmOptions/#member-intercept) — При `false` свободный член равен нулю. Тогда при нулевых признаках МНК предсказывает 0, логистическая регрессия — вероятность 0,5, пуассоновская — число, равное экспозиции (без неё 1). По умолчанию `true`.
- [`GlmOptions.confidence`](/foldy/ru/docs/reference/stats/GlmOptions/#member-confidence) — Уровень доверия строго между 0 и 1. По умолчанию `0.95`.
- [`GlmOptions.family`](/foldy/ru/docs/reference/stats/GlmOptions/#member-family) — Для двоичного отклика подходит `binomial`, для счётчиков — `poisson`.
- [`GlmOptions.response`](/foldy/ru/docs/reference/stats/GlmOptions/#member-response) — Для двоичного отклика выберите 0/1 или логическое значение. Для счётчика нужно неотрицательное безопасное целое.
- [`GlmOptions.exposure`](/foldy/ru/docs/reference/stats/GlmOptions/#member-exposure) — Только для Пуассона. Положительное время наблюдения или размер группы. Логарифм экспозиции входит в линейный предиктор с коэффициентом 1.
- [`GlmOptions.maxIterations`](/foldy/ru/docs/reference/stats/GlmOptions/#member-maxIterations) — Предел числа итераций обучения, положительное безопасное целое. Если сходимость не достигнута, возникает `NoConvergence`. По умолчанию `100`.
- [`GlmOptions.tolerance`](/foldy/ru/docs/reference/stats/GlmOptions/#member-tolerance) — Порог сходимости строго между 0 и 1. По умолчанию `1e-10`.

### Типы из сигнатуры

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

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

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

Результат

```json
["poisson",4,false]
```

## Поведение

Для `"binomial"` используется логит и отклик true/false или 0/1. Для `"poisson"` — логарифмическая связь и неотрицательные безопасные целые счётчики. Только пуассоновская модель принимает положительную `exposure`. Её логарифм входит в формулу с фиксированным коэффициентом 1.

Итеративно взвешенный метод наименьших квадратов по умолчанию использует `maxIterations: 100` и `tolerance: 1e-10`. Задайте положительное безопасное целое число итераций и допуск строго между 0 и 1. При `NoConvergence` проверьте разделимость классов и масштабы признаков, прежде чем увеличивать число итераций.

## См. также

- [Количество и вероятность](/foldy/ru/docs/generalized-models.md)

[`Stats.glm`](/foldy/ru/docs/reference/stats/Stats.glm.md) · [`GlmFamily`](/foldy/ru/docs/reference/stats/GlmFamily.md) · [`ModelOptions`](/foldy/ru/docs/reference/stats/adapter/ModelOptions.md) · [`Selector`](/foldy/ru/docs/reference/stats/Selector.md) · [`NumericColumns`](/foldy/ru/docs/reference/stats/NumericColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L35)
