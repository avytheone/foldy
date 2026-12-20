# Method

`@foldy/forecast` · type

Теги методов в параметрах модели, например `"naive"` или `"holtWinters"`. Для сужения типов используйте имена со строчной буквы, для объявления моделей — конструкторы с прописной.

```ts
import type { Method } from "@foldy/forecast"
```

## TypeScript

```ts
type Method = keyof Methods;
```

### Типы из сигнатуры

```ts
interface Methods {
    mean: {};
    naive: {};
    drift: {};
    movingAverage: {
        readonly window: number;
    };
    seasonalNaive: SeasonalOptions;
    ses: SesOptions;
    holt: HoltOptions;
    holtWinters: HoltWintersOptions;
    arima: ArimaOptions;
}
```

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

## См. также

- [Справочник Forecast](/foldy/ru/docs/forecast-api.md)

[`Forecast`](/foldy/ru/docs/reference/forecast/Forecast.md) · [`Parameters`](/foldy/ru/docs/reference/forecast/Parameters.md) · [`ForecastConstructor`](/foldy/ru/docs/reference/forecast/ForecastConstructor.md) · [`SeasonalOptions`](/foldy/ru/docs/reference/forecast/SeasonalOptions.md) · [`SesOptions`](/foldy/ru/docs/reference/forecast/SesOptions.md) · [`HoltOptions`](/foldy/ru/docs/reference/forecast/HoltOptions.md) · [`HoltWintersOptions`](/foldy/ru/docs/reference/forecast/HoltWintersOptions.md) · [`ArimaOptions`](/foldy/ru/docs/reference/forecast/ArimaOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L90)
