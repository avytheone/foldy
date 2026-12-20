# NamedGlm

`@foldy/stats` · type

Обученная GLM с идентичностью объявления и привязанным `predict`. Прогнозы выражены в вероятностях или ожидаемых количествах в шкале отклика.

```ts
import type { NamedGlm } from "@foldy/stats"
```

## TypeScript

```ts
type NamedGlm<I extends string, V extends number, X extends object, K extends string, N extends string, F extends GlmFamily> = GlmFit<X, K, F> & Named<I, V> & {
    readonly predict: Apply<X, N>;
};
```

```ts
family: F
hasExposure: boolean
iterations: number
deviance: number
nullDeviance: number
pearsonChiSquare: number
logLikelihood: number
aic: number
bic: number
coefficients: Readonly<Record<K, Coefficient>>
intercept: Coefficient | null
dfResidual: number
n: number
dropped: number
```

- [`NamedGlm.n`](/foldy/ru/docs/reference/stats/NamedGlm/#member-n) — Число строк, вошедших в расчёт.
- [`NamedGlm.dropped`](/foldy/ru/docs/reference/stats/NamedGlm/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`NamedGlm.family`](/foldy/ru/docs/reference/stats/NamedGlm/#member-family) — Биномиальная модель предсказывает вероятности, пуассоновская — ожидаемые количества событий.
- [`NamedGlm.coefficients`](/foldy/ru/docs/reference/stats/NamedGlm/#member-coefficients) — По одной записи `Coefficient` на имя признака из объявления. Оценки даны в шкале линейного предиктора. Свободный член вынесен отдельно.
- [`NamedGlm.intercept`](/foldy/ru/docs/reference/stats/NamedGlm/#member-intercept) — Оценка свободного члена или `null`, если формула фиксирует его на нуле. Поправка на экспозицию может сохраняться.
- [`NamedGlm.dfResidual`](/foldy/ru/docs/reference/stats/NamedGlm/#member-dfResidual) — Число учтённых наблюдений минус число оценённых коэффициентов, включая свободный член, если он оценивался.
- [`NamedGlm.logLikelihood`](/foldy/ru/docs/reference/stats/NamedGlm/#member-logLikelihood) — Суммарное логарифмическое правдоподобие при найденных параметрах. Сравнивайте модели на одних наблюдениях, в одной шкале отклика и с сопоставимыми функциями правдоподобия.
- [`NamedGlm.aic`](/foldy/ru/docs/reference/stats/NamedGlm/#member-aic) — Критерий Акаике, `2k − 2 log L` для k параметров. Среди сопоставимых моделей предпочтительнее меньшее значение.
- [`NamedGlm.bic`](/foldy/ru/docs/reference/stats/NamedGlm/#member-bic) — Байесовский информационный критерий, `k log n − 2 log L`. С ростом выборки штраф за каждый параметр увеличивается.
- [`NamedGlm.hasExposure`](/foldy/ru/docs/reference/stats/NamedGlm/#member-hasExposure) — Учитывалась ли экспозиция при обучении. Для сравнения прогнозируемых количеств задавайте экспозицию в тех же единицах.
- [`NamedGlm.iterations`](/foldy/ru/docs/reference/stats/NamedGlm/#member-iterations) — Число шагов итеративно перевзвешенного метода наименьших квадратов до сходимости. При отсутствии сходимости возникает `StatsError`.
- [`NamedGlm.deviance`](/foldy/ru/docs/reference/stats/NamedGlm/#member-deviance) — Удвоенная разность логарифмических правдоподобий насыщенной модели, точно описывающей каждое наблюдение, и обученной модели.
- [`NamedGlm.nullDeviance`](/foldy/ru/docs/reference/stats/NamedGlm/#member-nullDeviance) — Девианс базовой модели с общим средним или общей интенсивностью. В модели Пуассона исходная экспозиция сохраняется и при этом сравнении.
- [`NamedGlm.pearsonChiSquare`](/foldy/ru/docs/reference/stats/NamedGlm/#member-pearsonChiSquare) — Сумма квадратов остатков Пирсона. Для счётчиков большое отношение к `dfResidual` даёт повод проверить, чем вызван дополнительный разброс.
- [`NamedGlm.predict`](/foldy/ru/docs/reference/stats/NamedGlm/#member-predict) — Строит ленивый фрейм со средними на шкале отклика. Для логита это вероятность. Пуассоновской модели с экспозицией значение экспозиции нужно и при применении.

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
import type { GlmModel, NamedGlm } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type X = { readonly x: number }
type Y = { readonly y: number }
const visits: GlmModel<"lab/Visits", 1, X, Y, "size", "n", "poisson"> =
  Stats.Glm("lab/Visits", {
    version: 1, family: "poisson", as: "n",
    requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
    predictors: $ => ({ size: $.x }), response: $ => $.y,
  })
const read = visits.fit(data).pipe(Effect.provide(Frame.local))
const model: NamedGlm<"lab/Visits", 1, X, "size", "n", "poisson"> =
  await Effect.runPromise(read)
const next = Frame.fromRows([{ x: 2 }])
const explicit = model.predict(next)
const current = await Effect.runPromise(visits.predict(next).pipe(
  Effect.provideService(visits.Current, model),
))
const score = Frame.collect(explicit).pipe(Effect.provide(Frame.local))
const other = Frame.collect(current).pipe(Effect.provide(Frame.local))
const [a, b] = await Effect.runPromise(Effect.all([score, other]))
console.log(JSON.stringify([model.family, model.n, a[0]!.n === b[0]!.n]))
```

Результат

```json
["poisson",4,true]
```

## Поведение

Вызов `model.predict(data)` у обученной модели даёт ленивый фрейм с новым столбцом. По умолчанию `as` равно `"prediction"`. Вызов `Model.predict(data)` у класса возвращает Effect, который выбирает модель через `Model.Current`. Оба вызова оставляют чтение строк на потом.

Применение модели сохраняет входные строки, их ошибки и сервисы. Пустой вход даёт пустой результат. Во время выполнения каждый используемый признак и результат должны быть конечными. Пропуски могут дать `Frame.DataViolation`. Для новых столбцов нужны свободные имена, иначе возможна `Frame.InvalidPlan` или конфликт при исполнении. Перед запуском на Polars проверьте источник и выражения через `Frame.check`.

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`Stats.Glm`](/foldy/ru/docs/reference/stats/Stats.Glm-model.md) · [`GlmFit`](/foldy/ru/docs/reference/stats/GlmFit.md) · [`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`GlmFamily`](/foldy/ru/docs/reference/stats/GlmFamily.md) · [`Identity`](/foldy/ru/docs/reference/stats/adapter/Identity.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/ru/docs/reference/stats/adapter/Fresh.md) · [`Scored`](/foldy/ru/docs/reference/stats/Scored.md) · [`Coefficient`](/foldy/ru/docs/reference/stats/Coefficient.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L105)
