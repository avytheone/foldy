# ArimaOptions

`@foldy/forecast` · type

В `order: [p, d, q]` нужны неотрицательные целые с `p + q <= 12` и `d` из {0, 1, 2}. Свободный член в шкале разностей по умолчанию включён при d = 0 и выключен в остальных случаях. При d = 2 включать его нельзя.

```ts
import type { ArimaOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface ArimaOptions {
    readonly order: readonly [
        p: number,
        d: 0 | 1 | 2,
        q: number
    ];
    readonly constant?: boolean;
}
```

- [`ArimaOptions.order`](/foldy/ru/docs/reference/forecast/ArimaOptions/#member-order) — Целые порядки [p, d, q]. Порядки авторегрессии и скользящего среднего неотрицательны, `p + q <= 12`. Разности берутся ноль, один или два раза.
- [`ArimaOptions.constant`](/foldy/ru/docs/reference/forecast/ArimaOptions/#member-constant) — При d = 0 включена по умолчанию. При d = 1 можно явно разрешить дрейф. При d = 2 константа запрещена.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ArimaOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { order: [0, 1, 0], constant: true } satisfies ArimaOptions
class Demand extends Forecast.Arima("lab/Demand", {
  ...daily, version: 1, ...tuning,
}) {}

const read = Effect.gen(function* () {
  const model = yield* Demand.fit(data)
  const future = yield* model.predict({ horizon: 2 })
  const rows = yield* Frame.collect(future)
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
[6.8,7.6]
```

## Поведение

Для обучения нужно минимум `d + 2*p + q + Number(constant) + 1` строк. Модель фиксирует начальные наблюдения и применяет условный метод наименьших квадратов. Члены MA входят со знаком плюс. Порядок выбирается вручную, поиск может прийти к локальному оптимуму.

## См. также

- [Как авторегрессия использует прошлое](/foldy/ru/docs/arima.md)

[`Forecast.Arima`](/foldy/ru/docs/reference/forecast/Forecast.Arima.md) · [`Forecast.Drift`](/foldy/ru/docs/reference/forecast/Forecast.Drift.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L71)
