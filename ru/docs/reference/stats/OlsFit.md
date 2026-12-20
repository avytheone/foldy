# OlsFit

`@foldy/stats` · type

Гауссовская модель содержит характеристики ошибки и качества подгонки. При нулевой общей вариации `rSquared` и скорректированный коэффициент равны `null`.

```ts
import type { OlsFit } from "@foldy/stats"
```

## TypeScript

```ts
interface OlsFit<in out A extends object, K extends string> extends RegressionFit<A, K> {
    readonly family: "gaussian";
    readonly covariance: "classical" | "HC3";
    readonly residualStdError: number;
    readonly residualSumSquares: number;
    readonly rSquared: number | null;
    readonly adjustedRSquared: number | null;
    readonly fStatistic: number | null;
    readonly fPValue: number | null;
}
```

```ts
coefficients: Readonly<Record<K, Coefficient>>
intercept: Coefficient | null
dfResidual: number
logLikelihood: number | null
aic: number | null
bic: number | null
n: number
dropped: number
```

- [`OlsFit.n`](/foldy/ru/docs/reference/stats/OlsFit/#member-n) — Число строк, вошедших в расчёт.
- [`OlsFit.dropped`](/foldy/ru/docs/reference/stats/OlsFit/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`OlsFit.family`](/foldy/ru/docs/reference/stats/OlsFit/#member-family) — Гауссовская модель. Изменения отклика выражены в исходных единицах.
- [`OlsFit.coefficients`](/foldy/ru/docs/reference/stats/OlsFit/#member-coefficients) — По одной записи `Coefficient` на имя признака из объявления. Оценки даны в шкале линейного предиктора. Свободный член вынесен отдельно.
- [`OlsFit.intercept`](/foldy/ru/docs/reference/stats/OlsFit/#member-intercept) — Оценка свободного члена или `null`, если формула фиксирует его на нуле. Поправка на экспозицию может сохраняться.
- [`OlsFit.dfResidual`](/foldy/ru/docs/reference/stats/OlsFit/#member-dfResidual) — Число учтённых наблюдений минус число оценённых коэффициентов, включая свободный член, если он оценивался.
- [`OlsFit.logLikelihood`](/foldy/ru/docs/reference/stats/OlsFit/#member-logLikelihood) — Суммарное логарифмическое правдоподобие. При нулевой сумме квадратов остатков в гауссовской модели равно `null`.
- [`OlsFit.aic`](/foldy/ru/docs/reference/stats/OlsFit/#member-aic) — `2k − 2 log L`. За k Foldy берёт число оценённых коэффициентов со свободным членом, если он оценивался. Без оценки правдоподобия вернётся `null`.
- [`OlsFit.bic`](/foldy/ru/docs/reference/stats/OlsFit/#member-bic) — `k log n − 2 log L` или `null` при отсутствии конечной оценки правдоподобия. Сравнивайте модели для одних и тех же наблюдений и отклика.
- [`OlsFit.covariance`](/foldy/ru/docs/reference/stats/OlsFit/#member-covariance) — Метод оценки неопределённости коэффициентов. HC3 допускает неодинаковую дисперсию ошибок и при расчёте ковариации придаёт больший вес наблюдениям с высоким рычагом.
- [`OlsFit.residualSumSquares`](/foldy/ru/docs/reference/stats/OlsFit/#member-residualSumSquares) — Сумма квадратов остатков при обучении в квадрате единиц отклика. При точной подгонке малые следы округления могут быть обнулены.
- [`OlsFit.residualStdError`](/foldy/ru/docs/reference/stats/OlsFit/#member-residualStdError) — Корень из `residualSumSquares / dfResidual`. Описывает разброс остатков на обучающих данных.
- [`OlsFit.rSquared`](/foldy/ru/docs/reference/stats/OlsFit/#member-rSquared) — Единица минус доля остаточной суммы квадратов в общей. За базу берётся среднее при наличии свободного члена и ноль при его отсутствии. При нулевой общей сумме вернётся `null`.
- [`OlsFit.adjustedRSquared`](/foldy/ru/docs/reference/stats/OlsFit/#member-adjustedRSquared) — R² с поправкой на число степеней свободы, затраченных на модель. Может быть отрицательным. Если R² не определён, равен `null`.
- [`OlsFit.fStatistic`](/foldy/ru/docs/reference/stats/OlsFit/#member-fStatistic) — Общий классический F-критерий для гипотезы о равенстве всех наклонов нулю. При HC3 или нулевой остаточной дисперсии равен `null`.
- [`OlsFit.fPValue`](/foldy/ru/docs/reference/stats/OlsFit/#member-fPValue) — Вероятность в правом хвосте для общего F-критерия. При отсутствии `fStatistic` равна `null`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type OlsFit, type OlsOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const options: OlsOptions<Row, "size"> = { response: $ => $.y, predictors: $ => ({ size: $.x }) }
const read = data.pipe(
  Stats.ols(options),
  Effect.provide(Frame.local),
)
const result: OlsFit<Row, "size"> = await Effect.runPromise(read)
console.log(JSON.stringify(Number(result.coefficients.size.estimate.toFixed(2))))
```

Результат

```json
2
```

## Поведение

При нулевой остаточной дисперсии правдоподобие, информационные критерии и F-тест равны `null`. При HC3 классического F-теста также нет. Для совместных ограничений с оценённой ковариацией используйте `Stats.wald`.

## См. также

- [Прогноз продаж](/foldy/ru/docs/regression.md)

[`Stats.ols`](/foldy/ru/docs/reference/stats/Stats.ols.md) · [`RegressionFit`](/foldy/ru/docs/reference/stats/RegressionFit.md) · [`Stats.contrast`](/foldy/ru/docs/reference/stats/Stats.contrast.md) · [`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`Coefficient`](/foldy/ru/docs/reference/stats/Coefficient.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L88)
