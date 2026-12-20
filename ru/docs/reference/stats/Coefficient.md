# Coefficient

`@foldy/stats` · type

Оценка и стандартная ошибка в шкале линейного предиктора. В МНК используется t-распределение, в GLM — асимптотическое нормальное приближение. При нулевой стандартной ошибке `statistic` и `pValue` равны `null`. Для отдельного коэффициента проверяется отличие от нуля.

```ts
import type { Coefficient } from "@foldy/stats"
```

## TypeScript

```ts
interface Coefficient {
    readonly estimate: number;
    readonly standardError: number;
    readonly statistic: number | null;
    readonly pValue: number | null;
    readonly confidenceInterval: ConfidenceInterval;
}
```

- [`Coefficient.estimate`](/foldy/ru/docs/reference/stats/Coefficient/#member-estimate) — Оценка коэффициента или линейного контраста в шкале функции связи. При логарифмической связи экспонента наклона даёт множитель на единицу признака при прочих равных, включая экспозицию.
- [`Coefficient.standardError`](/foldy/ru/docs/reference/stats/Coefficient/#member-standardError) — Стандартная ошибка оценки по ковариационной матрице модели. Для контраста учитываются и ковариации между коэффициентами.
- [`Coefficient.statistic`](/foldy/ru/docs/reference/stats/Coefficient/#member-statistic) — Отклонение от проверяемого значения в стандартных ошибках. При нулевой стандартной ошибке равно `null`.
- [`Coefficient.pValue`](/foldy/ru/docs/reference/stats/Coefficient/#member-pValue) — Используется распределение Стьюдента для гауссовской модели и нормальное для обобщённых линейных моделей. При отсутствии статистики равно `null`.
- [`Coefficient.confidenceInterval`](/foldy/ru/docs/reference/stats/Coefficient/#member-confidenceInterval) — Границы для коэффициента или контраста. Шкала та же, что и у `estimate`.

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

## См. также

- [Прогноз продаж](/foldy/ru/docs/regression.md)

[`Stats.contrast`](/foldy/ru/docs/reference/stats/Stats.contrast.md) · [`RegressionFit`](/foldy/ru/docs/reference/stats/RegressionFit.md) · [`ConfidenceInterval`](/foldy/ru/docs/reference/stats/ConfidenceInterval.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L55)
