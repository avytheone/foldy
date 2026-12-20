# NamedOls

`@foldy/stats` · type

Результат МНК, связанный с классом объявления. Можно читать коэффициенты, кодировать согласованным кодеком и вызывать привязанный `predict` без сервиса модели.

```ts
import type { NamedOls } from "@foldy/stats"
```

## TypeScript

```ts
type NamedOls<I extends string, V extends number, X extends object, K extends string, N extends string> = OlsFit<X, K> & Named<I, V> & {
    readonly predict: Apply<X, N>;
};
```

```ts
family: "gaussian"
covariance: "classical" | "HC3"
residualStdError: number
residualSumSquares: number
rSquared: number | null
adjustedRSquared: number | null
fStatistic: number | null
fPValue: number | null
coefficients: Readonly<Record<K, Coefficient>>
intercept: Coefficient | null
dfResidual: number
logLikelihood: number | null
aic: number | null
bic: number | null
n: number
dropped: number
```

- [`NamedOls.n`](/foldy/ru/docs/reference/stats/NamedOls/#member-n) — Число строк, вошедших в расчёт.
- [`NamedOls.dropped`](/foldy/ru/docs/reference/stats/NamedOls/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`NamedOls.family`](/foldy/ru/docs/reference/stats/NamedOls/#member-family) — Гауссовская модель. Изменения отклика выражены в исходных единицах.
- [`NamedOls.coefficients`](/foldy/ru/docs/reference/stats/NamedOls/#member-coefficients) — По одной записи `Coefficient` на имя признака из объявления. Оценки даны в шкале линейного предиктора. Свободный член вынесен отдельно.
- [`NamedOls.intercept`](/foldy/ru/docs/reference/stats/NamedOls/#member-intercept) — Оценка свободного члена или `null`, если формула фиксирует его на нуле. Поправка на экспозицию может сохраняться.
- [`NamedOls.dfResidual`](/foldy/ru/docs/reference/stats/NamedOls/#member-dfResidual) — Число учтённых наблюдений минус число оценённых коэффициентов, включая свободный член, если он оценивался.
- [`NamedOls.logLikelihood`](/foldy/ru/docs/reference/stats/NamedOls/#member-logLikelihood) — Суммарное логарифмическое правдоподобие. При нулевой сумме квадратов остатков в гауссовской модели равно `null`.
- [`NamedOls.aic`](/foldy/ru/docs/reference/stats/NamedOls/#member-aic) — `2k − 2 log L`. За k Foldy берёт число оценённых коэффициентов со свободным членом, если он оценивался. Без оценки правдоподобия вернётся `null`.
- [`NamedOls.bic`](/foldy/ru/docs/reference/stats/NamedOls/#member-bic) — `k log n − 2 log L` или `null` при отсутствии конечной оценки правдоподобия. Сравнивайте модели для одних и тех же наблюдений и отклика.
- [`NamedOls.covariance`](/foldy/ru/docs/reference/stats/NamedOls/#member-covariance) — Метод оценки неопределённости коэффициентов. HC3 допускает неодинаковую дисперсию ошибок и при расчёте ковариации придаёт больший вес наблюдениям с высоким рычагом.
- [`NamedOls.residualSumSquares`](/foldy/ru/docs/reference/stats/NamedOls/#member-residualSumSquares) — Сумма квадратов остатков при обучении в квадрате единиц отклика. При точной подгонке малые следы округления могут быть обнулены.
- [`NamedOls.residualStdError`](/foldy/ru/docs/reference/stats/NamedOls/#member-residualStdError) — Корень из `residualSumSquares / dfResidual`. Описывает разброс остатков на обучающих данных.
- [`NamedOls.rSquared`](/foldy/ru/docs/reference/stats/NamedOls/#member-rSquared) — Единица минус доля остаточной суммы квадратов в общей. За базу берётся среднее при наличии свободного члена и ноль при его отсутствии. При нулевой общей сумме вернётся `null`.
- [`NamedOls.adjustedRSquared`](/foldy/ru/docs/reference/stats/NamedOls/#member-adjustedRSquared) — R² с поправкой на число степеней свободы, затраченных на модель. Может быть отрицательным. Если R² не определён, равен `null`.
- [`NamedOls.fStatistic`](/foldy/ru/docs/reference/stats/NamedOls/#member-fStatistic) — Общий классический F-критерий для гипотезы о равенстве всех наклонов нулю. При HC3 или нулевой остаточной дисперсии равен `null`.
- [`NamedOls.fPValue`](/foldy/ru/docs/reference/stats/NamedOls/#member-fPValue) — Вероятность в правом хвосте для общего F-критерия. При отсутствии `fStatistic` равна `null`.
- [`NamedOls.predict`](/foldy/ru/docs/reference/stats/NamedOls/#member-predict) — Строит ленивый фрейм с прогнозом по этой модели. Имя из `as` должно быть свободно. Недопустимые значения признаков при выполнении могут дать ошибку `finite-projection-binding`. [Пример](/foldy/ru/docs/reference/stats/Stats.Ols-model.md)

### Типы из сигнатуры

```ts
type Named<I extends string, V extends number> = {
    readonly [owner]: Identity<I, V>;
};
```

```ts
type Apply<X extends object, N extends string> = <B extends X, E, R>(frame: Input<B, E, R, N>) => Output<B, E, R, N>;
```

```ts
type Input<B extends object, E, R, N extends string> = Frame<B, E, R> & Fresh<B, N>;
```

```ts
type Output<B extends object, E, R, N extends string> = Frame<Scored<B, N>, E, R>;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { OlsModel, NamedOls } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

type X = { readonly x: number }
type Y = { readonly y: number }
const spec: OlsModel<"lab/Cost", 1, X, Y, "size", "prediction"> = Cost
const read = spec.fit(data).pipe(Effect.provide(Frame.local))
const model: NamedOls<"lab/Cost", 1, X, "size", "prediction"> =
  await Effect.runPromise(read)
console.log(JSON.stringify(model.coefficients.size.estimate.toFixed(2)))
```

Результат

```json
"2.00"
```

## Поведение

Вызов `model.predict(data)` у обученной модели даёт ленивый фрейм с новым столбцом. По умолчанию `as` равно `"prediction"`. Вызов `Model.predict(data)` у класса возвращает Effect, который выбирает модель через `Model.Current`. Оба вызова оставляют чтение строк на потом.

Применение модели сохраняет входные строки, их ошибки и сервисы. Пустой вход даёт пустой результат. Во время выполнения каждый используемый признак и результат должны быть конечными. Пропуски могут дать `Frame.DataViolation`. Для новых столбцов нужны свободные имена, иначе возможна `Frame.InvalidPlan` или конфликт при исполнении. Перед запуском на Polars проверьте источник и выражения через `Frame.check`.

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md) · [`OlsFit`](/foldy/ru/docs/reference/stats/OlsFit.md) · [`Stats.predict`](/foldy/ru/docs/reference/stats/Stats.predict.md) · [`Identity`](/foldy/ru/docs/reference/stats/adapter/Identity.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/ru/docs/reference/stats/adapter/Fresh.md) · [`Scored`](/foldy/ru/docs/reference/stats/Scored.md) · [`Coefficient`](/foldy/ru/docs/reference/stats/Coefficient.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L66)
