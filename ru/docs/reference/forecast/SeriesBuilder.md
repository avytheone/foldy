# SeriesBuilder

`@foldy/forecast` · type

Тип перегруженной функции `Forecast.series`. Карта схем задаёт форму строки для обоих селекторов. При передаче полей сохраняются их конкретные типы для применения вне модели.

```ts
import type { SeriesBuilder } from "@foldy/forecast"
```

## TypeScript

```ts
interface SeriesBuilder {
    <const C extends ColumnSchemas>(options: SeriesOptions<C>): SeriesOptions<C>;
    <const C extends ColumnSchemas, Time extends Measurement<C> = Measurement<C>, Value extends Measurement<C> = Measurement<C>>(options: SeriesInput<C, Time, Value>): SeriesInput<C, Time, Value>;
}
```

### Типы из сигнатуры

```ts
type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type SeriesInput, type SeriesBuilder } from "@foldy/forecast"

const Row = Schema.Struct({ day: Schema.Number, units: Schema.Number })
const makeSeries: SeriesBuilder = Forecast.series
const daily = makeSeries({
  requires: Row.fields,
  time: Frame.field(Row, "day"), value: $ => $.units,
} satisfies SeriesInput<typeof Row.fields>)
class Demand extends Forecast.Naive("lab/Demand", {
  ...daily, version: 1,
}) {}
const data = Frame.fromRows([{ day: 1, units: 7 }, { day: 2, units: 4 }])
const read = data.pipe(Demand.fit, Effect.provide(Frame.local))
const model = await Effect.runPromise(read)
console.log(JSON.stringify([daily.time.name, model.lastTime]))
```

Результат

```json
["day",2]
```

## См. также

- [Сколько копий Relay заказать?](/foldy/ru/docs/forecast.md)

[`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`SeriesInput`](/foldy/ru/docs/reference/forecast/SeriesInput.md) · [`SeriesOptions`](/foldy/ru/docs/reference/forecast/SeriesOptions.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L24)
