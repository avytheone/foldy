# RegressionFit

`@foldy/stats` · type

Общий отчёт о регрессии. Тип `A` задаёт вход для повторного использования признаков, `K` — имена признаков при обучении. При отключённом свободном члене `intercept` равен `null`. Поле `dfResidual` равно числу полных строк за вычетом числа коэффициентов.

```ts
import type { RegressionFit } from "@foldy/stats"
```

## TypeScript

```ts
interface RegressionFit<in out A extends object, K extends string> extends SampleSize {
    readonly family: Family;
    readonly coefficients: Readonly<Record<K, Coefficient>>;
    readonly intercept: Coefficient | null;
    readonly dfResidual: number;
    readonly logLikelihood: number | null;
    readonly aic: number | null;
    readonly bic: number | null;
    readonly [modelInput]?: (row: A) => A;
    readonly [model]: Parameters<K>;
}
```

```ts
n: number
dropped: number
```

- [`RegressionFit.n`](/foldy/ru/docs/reference/stats/RegressionFit/#member-n) — Число строк, вошедших в расчёт.
- [`RegressionFit.dropped`](/foldy/ru/docs/reference/stats/RegressionFit/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`RegressionFit.family`](/foldy/ru/docs/reference/stats/RegressionFit/#member-family) — Модель отклика. Для гауссовского семейства используется тождественная функция связи, для биномиального — логит, для пуассоновского — логарифм.
- [`RegressionFit.coefficients`](/foldy/ru/docs/reference/stats/RegressionFit/#member-coefficients) — По одной записи `Coefficient` на имя признака из объявления. Оценки даны в шкале линейного предиктора. Свободный член вынесен отдельно.
- [`RegressionFit.intercept`](/foldy/ru/docs/reference/stats/RegressionFit/#member-intercept) — Оценка свободного члена или `null`, если формула фиксирует его на нуле. Поправка на экспозицию может сохраняться.
- [`RegressionFit.dfResidual`](/foldy/ru/docs/reference/stats/RegressionFit/#member-dfResidual) — Число учтённых наблюдений минус число оценённых коэффициентов, включая свободный член, если он оценивался.
- [`RegressionFit.logLikelihood`](/foldy/ru/docs/reference/stats/RegressionFit/#member-logLikelihood) — Суммарное логарифмическое правдоподобие. При нулевой сумме квадратов остатков в гауссовской модели равно `null`.
- [`RegressionFit.aic`](/foldy/ru/docs/reference/stats/RegressionFit/#member-aic) — `2k − 2 log L`. За k Foldy берёт число оценённых коэффициентов со свободным членом, если он оценивался. Без оценки правдоподобия вернётся `null`.
- [`RegressionFit.bic`](/foldy/ru/docs/reference/stats/RegressionFit/#member-bic) — `k log n − 2 log L` или `null` при отсутствии конечной оценки правдоподобия. Сравнивайте модели для одних и тех же наблюдений и отклика.

### Типы из сигнатуры

```ts
type Family = "gaussian" | "binomial" | "poisson";
```

```ts
interface Parameters<K extends string> extends Layout<K> {
    readonly beta: readonly number[];
    readonly covariance: Columns;
    readonly unit: number;
    readonly residualVariance: number | null;
    readonly squares: {
        readonly residual: number;
        readonly total: number;
    } | null;
}
```

```ts
type Layout<K extends string> = Pick<Design<K>, "features" | "expressions" | "exposureExpression" | "intercept" | "confidence">;
```

```ts
interface Design<K extends string> extends SampleSize {
    readonly x: number[][];
    readonly y: number[];
    readonly keys: readonly Category[] | undefined;
    readonly features: readonly Feature<K>[];
    readonly intercept: boolean;
    readonly expressions: ScopedColumns<number | null | undefined, K>;
    readonly exposureExpression: Frame.Expr<number | null | undefined> | undefined;
    readonly exposure: readonly number[] | undefined;
    readonly confidence: number;
}
```

```ts
interface Feature<K extends string> {
    readonly name: K;
    readonly unit: number;
    readonly origin: number;
    readonly offset: number;
    readonly scale: number;
}
```

```ts
type Columns = readonly (readonly number[])[];
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type RegressionFit, type Coefficient } from "@foldy/stats"
import type { ModelOptions } from "@foldy/stats/adapter"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const common: ModelOptions<Row, "size"> = { predictors: $ => ({ size: $.x }) }
const slope = (fit: RegressionFit<Row, "size">): Coefficient =>
  fit.coefficients.size

const read = Effect.gen(function* () {
  const fit = yield* Stats.ols(data, { ...common, response: $ => $.y })
  const count = yield* Stats.glm(data, {
    ...common, family: "poisson", response: $ => $.y,
  })
  return [fit, count].map(model => slope(model).estimate.toFixed(2))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Результат

```json
["2.00","0.38"]
```

## Поведение

Для статистического вывода или прогнозов сохраните исходное значение модели. При копировании таблицы коэффициентов теряются выражения и ковариация. Для сериализации используйте кодек `Fitted` объявленной модели.

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`OlsFit`](/foldy/ru/docs/reference/stats/OlsFit.md) · [`GlmFit`](/foldy/ru/docs/reference/stats/GlmFit.md) · [`Coefficient`](/foldy/ru/docs/reference/stats/Coefficient.md) · [`Stats.predict`](/foldy/ru/docs/reference/stats/Stats.predict.md) · [`SampleSize`](/foldy/ru/docs/reference/stats/SampleSize.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md) · [`ScopedColumns`](/foldy/ru/docs/reference/frame/adapter/ScopedColumns.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L76)
