# GlmFit

`@foldy/stats` · type

Поле `iterations` показывает число итераций, `deviance` и `nullDeviance` позволяют сравнить модель с базовой. Перед прогнозом счётчиков проверьте `hasExposure`. Коэффициенты находятся в шкале функции связи. Вероятность или ожидаемое количество даёт `Stats.estimate`.

```ts
import type { GlmFit } from "@foldy/stats"
```

## TypeScript

```ts
interface GlmFit<in out A extends object, K extends string, F extends GlmFamily = GlmFamily> extends RegressionFit<A, K> {
    readonly family: F;
    readonly hasExposure: boolean;
    readonly iterations: number;
    readonly deviance: number;
    readonly nullDeviance: number;
    readonly pearsonChiSquare: number;
    readonly logLikelihood: number;
    readonly aic: number;
    readonly bic: number;
}
```

```ts
coefficients: Readonly<Record<K, Coefficient>>
intercept: Coefficient | null
dfResidual: number
n: number
dropped: number
```

- [`GlmFit.n`](/foldy/ru/docs/reference/stats/GlmFit/#member-n) — Число строк, вошедших в расчёт.
- [`GlmFit.dropped`](/foldy/ru/docs/reference/stats/GlmFit/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`GlmFit.family`](/foldy/ru/docs/reference/stats/GlmFit/#member-family) — Биномиальная модель предсказывает вероятности, пуассоновская — ожидаемые количества событий.
- [`GlmFit.coefficients`](/foldy/ru/docs/reference/stats/GlmFit/#member-coefficients) — По одной записи `Coefficient` на имя признака из объявления. Оценки даны в шкале линейного предиктора. Свободный член вынесен отдельно.
- [`GlmFit.intercept`](/foldy/ru/docs/reference/stats/GlmFit/#member-intercept) — Оценка свободного члена или `null`, если формула фиксирует его на нуле. Поправка на экспозицию может сохраняться.
- [`GlmFit.dfResidual`](/foldy/ru/docs/reference/stats/GlmFit/#member-dfResidual) — Число учтённых наблюдений минус число оценённых коэффициентов, включая свободный член, если он оценивался.
- [`GlmFit.logLikelihood`](/foldy/ru/docs/reference/stats/GlmFit/#member-logLikelihood) — Суммарное логарифмическое правдоподобие при найденных параметрах. Сравнивайте модели на одних наблюдениях, в одной шкале отклика и с сопоставимыми функциями правдоподобия.
- [`GlmFit.aic`](/foldy/ru/docs/reference/stats/GlmFit/#member-aic) — Критерий Акаике, `2k − 2 log L` для k параметров. Среди сопоставимых моделей предпочтительнее меньшее значение.
- [`GlmFit.bic`](/foldy/ru/docs/reference/stats/GlmFit/#member-bic) — Байесовский информационный критерий, `k log n − 2 log L`. С ростом выборки штраф за каждый параметр увеличивается.
- [`GlmFit.hasExposure`](/foldy/ru/docs/reference/stats/GlmFit/#member-hasExposure) — Учитывалась ли экспозиция при обучении. Для сравнения прогнозируемых количеств задавайте экспозицию в тех же единицах.
- [`GlmFit.iterations`](/foldy/ru/docs/reference/stats/GlmFit/#member-iterations) — Число шагов итеративно перевзвешенного метода наименьших квадратов до сходимости. При отсутствии сходимости возникает `StatsError`.
- [`GlmFit.deviance`](/foldy/ru/docs/reference/stats/GlmFit/#member-deviance) — Удвоенная разность логарифмических правдоподобий насыщенной модели, точно описывающей каждое наблюдение, и обученной модели.
- [`GlmFit.nullDeviance`](/foldy/ru/docs/reference/stats/GlmFit/#member-nullDeviance) — Девианс базовой модели с общим средним или общей интенсивностью. В модели Пуассона исходная экспозиция сохраняется и при этом сравнении.
- [`GlmFit.pearsonChiSquare`](/foldy/ru/docs/reference/stats/GlmFit/#member-pearsonChiSquare) — Сумма квадратов остатков Пирсона. Для счётчиков большое отношение к `dfResidual` даёт повод проверить, чем вызван дополнительный разброс.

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

## См. также

- [Количество и вероятность](/foldy/ru/docs/generalized-models.md)

[`Stats.glm`](/foldy/ru/docs/reference/stats/Stats.glm.md) · [`RegressionFit`](/foldy/ru/docs/reference/stats/RegressionFit.md) · [`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`GlmFamily`](/foldy/ru/docs/reference/stats/GlmFamily.md) · [`Coefficient`](/foldy/ru/docs/reference/stats/Coefficient.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L100)
