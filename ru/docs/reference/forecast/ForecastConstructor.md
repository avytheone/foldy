# ForecastConstructor

`@foldy/forecast` · type

Функция, возвращающая класс метода прогнозирования `K`. Параметры `I` и `V` сохраняют литеральную идентичность. Карта схем `C` определяет форму обучающей строки.

```ts
import type { ForecastConstructor } from "@foldy/forecast"
```

## TypeScript

```ts
interface ForecastConstructor<K extends Method> {
    <const I extends string, const V extends number, const C extends ColumnSchemas>(id: I, options: SeriesInput<C> & Methods[K] & {
        readonly version: V;
    }): ForecastModel<I, V, RequiredColumns<C>, K>;
}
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
import { Forecast, type ForecastConstructor, type ForecastModel } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)

const build: ForecastConstructor<"mean"> = Forecast.Mean
type Row = Frame.Row<typeof data>
const demand: ForecastModel<"lab/Level", 1, Row, "mean"> =
  build("lab/Level", { ...daily, version: 1 })

const read = demand.fit(data).pipe(Effect.provide(Frame.local))
const model = await Effect.runPromise(read)
const forecast = Effect.gen(function* () {
  const next = yield* demand.predict({ horizon: 2 })
  const total = yield* demand.total({ horizon: 2 })
  const rows = yield* Frame.collect(next)
  return [model.parameters.level, rows.map(row => row.prediction), total.prediction]
}).pipe(Effect.provideService(demand.Current, model), Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(forecast)))
```

Результат

```json
[4,[4,4],8]
```

## Поведение

Задайте непустой идентификатор и положительное безопасное целое `version`. При неверной идентичности `StatsError` выбрасывается при объявлении. Ошибка настроек может проявиться как исключение при первом чтении `Fitted` или как ошибка Effect при `fit` и `backtest`.

Поле `requires` перечисляет декодированные столбцы. Выберите конечные числа `time` и `value` оптиками или выражениями. Обучение сортирует по времени и требует уникальные ключи с положительным конечным шагом `step`, по умолчанию 1. Пропуски, дубликаты и разрывы дают `InvalidObservation`.

## См. также

- [Справочник Forecast](/foldy/ru/docs/forecast-api.md)

[`ForecastModel`](/foldy/ru/docs/reference/forecast/ForecastModel.md) · [`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Method`](/foldy/ru/docs/reference/forecast/Method.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`SeriesInput`](/foldy/ru/docs/reference/forecast/SeriesInput.md) · [`SeasonalOptions`](/foldy/ru/docs/reference/forecast/SeasonalOptions.md) · [`SesOptions`](/foldy/ru/docs/reference/forecast/SesOptions.md) · [`HoltOptions`](/foldy/ru/docs/reference/forecast/HoltOptions.md) · [`HoltWintersOptions`](/foldy/ru/docs/reference/forecast/HoltWintersOptions.md) · [`ArimaOptions`](/foldy/ru/docs/reference/forecast/ArimaOptions.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/models.ts#L29)
