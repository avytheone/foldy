# Parameters

`@foldy/forecast` · type

Размеченное объединение численных состояний. Сужайте по `parameters.method`. Наивная модель хранит `last`, сезонная наивная — `cycle`, ARIMA — коэффициенты, последние наблюдения, инновации и опорные значения интегрирования.

```ts
import type { Parameters } from "@foldy/forecast"
```

## TypeScript

```ts
type Parameters = {
    readonly level: number;
    readonly method: "mean";
} | {
    readonly window: number;
    readonly level: number;
    readonly method: "movingAverage";
} | {
    readonly method: "naive";
    readonly last: number;
} | {
    readonly method: "drift";
    readonly last: number;
    readonly slope: number;
} | {
    readonly method: "seasonalNaive";
    readonly cycle: readonly number[];
} | {
    readonly alpha: number;
    readonly level: number;
    readonly method: "ses";
} | {
    readonly beta: number;
    readonly damping: number;
    readonly slope: number;
    readonly alpha: number;
    readonly level: number;
    readonly method: "holt";
} | {
    readonly gamma: number;
    readonly season: readonly number[];
    readonly beta: number;
    readonly damping: number;
    readonly slope: number;
    readonly alpha: number;
    readonly level: number;
    readonly method: "holtWinters";
} | {
    readonly method: "arima";
    readonly intercept: number;
    readonly ar: readonly number[];
    readonly ma: readonly number[];
    readonly observations: readonly number[];
    readonly innovations: readonly number[];
    readonly anchors: readonly number[];
}
```

- [`Parameters.method`](/foldy/ru/docs/reference/forecast/Parameters/#member-method) — Поле для различения вариантов состояния. Например, `last` есть у `naive` и `drift`, а `cycle` у `seasonalNaive`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ForecastSnapshot, type Parameters, type Method } from "@foldy/forecast"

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
  const model = yield* Demand.fit(data)
  const saved: ForecastSnapshot<"lab/Demand", 1> =
    yield* Schema.encodeEffect(Demand.Fitted)(model)
  const inspect = (params: Parameters) => {
    const method: Method = params.method
    return [method, params.method === "naive" ? params.last : null]
  }
  return [saved.format, saved.version, inspect(saved.parameters)]
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
["foldy/forecast/1",1,["naive",6]]
```

## Поведение

Читайте параметры для диагностики. Для восстановления нужен весь снимок. В состоянии метода нет, например, точки начала прогноза и шага.

## См. также

- [Справочник Forecast](/foldy/ru/docs/forecast-api.md)

[`FittedForecast`](/foldy/ru/docs/reference/forecast/FittedForecast.md) · [`Method`](/foldy/ru/docs/reference/forecast/Method.md) · [`ForecastSnapshot`](/foldy/ru/docs/reference/forecast/ForecastSnapshot.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/internal/state.ts#L24)
