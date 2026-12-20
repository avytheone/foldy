# ErrorMetrics

`@foldy/forecast` · type

Поле `mae` усредняет модули ошибок, `rmse` усиливает вклад больших промахов, `bias` усредняет разность факта и прогноза. Положительное смещение указывает на занижение. Все три величины выражены в единицах оцениваемого показателя.

```ts
import type { ErrorMetrics } from "@foldy/forecast"
```

## TypeScript

```ts
interface ErrorMetrics {
    readonly n: number;
    readonly mae: number;
    readonly rmse: number;
    readonly bias: number;
    readonly intervals: number;
    readonly coverage: number | null;
}
```

- [`ErrorMetrics.n`](/foldy/ru/docs/reference/forecast/ErrorMetrics/#member-n) — Число ошибок в расчёте. При пересечении проверочных горизонтов (`stride < horizon`) один ключ времени может несколько раз повлиять на общую оценку.
- [`ErrorMetrics.mae`](/foldy/ru/docs/reference/forecast/ErrorMetrics/#member-mae) — Среднее модулей ошибок в единицах прогнозируемой величины.
- [`ErrorMetrics.rmse`](/foldy/ru/docs/reference/forecast/ErrorMetrics/#member-rmse) — Корень из среднего квадрата ошибки. Крупные промахи влияют на него сильнее, чем на MAE.
- [`ErrorMetrics.bias`](/foldy/ru/docs/reference/forecast/ErrorMetrics/#member-bias) — Средняя ошибка со знаком. Положительное значение говорит о занижении прогноза в среднем. Ошибки разных знаков могут компенсировать друг друга.
- [`ErrorMetrics.intervals`](/foldy/ru/docs/reference/forecast/ErrorMetrics/#member-intervals) — Число строк с обеими границами интервала. Это знаменатель при расчёте покрытия.
- [`ErrorMetrics.coverage`](/foldy/ru/docs/reference/forecast/ErrorMetrics/#member-coverage) — Доля доступных интервалов, в которые попал факт, включая совпадения с границами. При `intervals`, равном нулю, вернётся `null`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type Accuracy, type ErrorMetrics } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
class Demand extends Forecast.Naive("lab/Demand", {
  ...daily, version: 1,
}) {}

const read = Effect.gen(function* () {
  const report = yield* Demand.backtest(data, { initial: 3, horizon: 2 })
  const daily: Accuracy = report.metrics
  const total: ErrorMetrics = report.totalMetrics
  return { daily: daily.mae, scaled: daily.mase?.toFixed(2), total: total.mae }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
{"daily":1.25,"scaled":"0.80","total":1.5}
```

## Поведение

Поле `n` считает все оценки. Поле `intervals` считает строки с обеими границами. Доля `coverage` показывает, как часто факт входит в эти интервалы, включая границы. Без интервалов она равна `null`.

## См. также

- [Сравнить прогноз с простым правилом](/foldy/ru/docs/evaluate-forecast.md)

[`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`Accuracy`](/foldy/ru/docs/reference/forecast/Accuracy.md) · [`CheckedTotal`](/foldy/ru/docs/reference/forecast/CheckedTotal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L27)
