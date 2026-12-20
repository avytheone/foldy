# Forecast.series

`@foldy/forecast` · function

Share a typed set of time and value selectors among model declarations. Returns the same options object. It does not read data or verify regularity.

```ts
import { Forecast } from "@foldy/forecast"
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

## Behavior

The callable overload retains selector functions. The field overload preserves the specific optic and its methods. Mixing one optic with one function is supported. Use `satisfies SeriesInput<typeof Row.fields>` to check annotated options without losing this information.

`requires` names decoded columns. Select finite numeric `time` and `value` via field optics or expressions. Training sorts by time and requires unique keys spaced by `step` (positive and finite, default 1). Missing cells, duplicates or gaps give `InvalidObservation`.

## TypeScript

Overload 1

```ts
<const C extends ColumnSchemas>(options: SeriesOptions<C>): SeriesOptions<C>
```

Overload 2

```ts
<const C extends ColumnSchemas, Time extends Measurement<C> = Measurement<C>, Value extends Measurement<C> = Measurement<C>>(options: SeriesInput<C, Time, Value>): SeriesInput<C, Time, Value>
```

### Supporting types

```ts
type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>;
```

## See also

- [How many copies of Relay?](/foldy/docs/forecast.md)

- [Repeat the last week](/foldy/docs/examples/forecast/relay.md)
- [Stop the series at day 70](/foldy/docs/examples/forecast/week-11.md)

[`SeriesBuilder`](/foldy/docs/reference/forecast/SeriesBuilder.md) · [`SeriesInput`](/foldy/docs/reference/forecast/SeriesInput.md) · [`SeriesOptions`](/foldy/docs/reference/forecast/SeriesOptions.md) · [`Forecast.Naive`](/foldy/docs/reference/forecast/Forecast.Naive.md) · [`Frame.field`](/foldy/docs/reference/frame/Frame.field.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L31)
