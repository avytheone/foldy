# SeriesBuilder

`@foldy/forecast` · type

Overloaded type of `Forecast.series`. The schema map provides the row shape for both selectors. Supplying fields preserves their specific types for use outside the model.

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

### Supporting types

```ts
type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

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

Expected output

```json
["day",2]
```

## See also

- [How many copies of Relay?](/foldy/docs/forecast.md)

[`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`SeriesInput`](/foldy/docs/reference/forecast/SeriesInput.md) · [`SeriesOptions`](/foldy/docs/reference/forecast/SeriesOptions.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L24)
