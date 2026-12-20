# SeriesInput

`@foldy/forecast` · type

Allow either field optics or selectors in the two measurement roles. The generic parameters `Time` and `Value` preserve the supplied readers separately.

```ts
import type { SeriesInput } from "@foldy/forecast"
```

## TypeScript

```ts
type SeriesInput<C extends ColumnSchemas, Time extends Measurement<C> = Measurement<C>, Value extends Measurement<C> = Measurement<C>> = Omit<SeriesOptions<C>, "time" | "value"> & {
    readonly time: Time;
    readonly value: Value;
};
```

```ts
maxRows?: number
step?: number
requires: C
```

- [`SeriesInput.requires`](/foldy/docs/reference/forecast/SeriesInput/#member-requires) — Describe decoded input columns. Validate external rows at the source.
- [`SeriesInput.time`](/foldy/docs/reference/forecast/SeriesInput/#member-time) — Finite numeric key. After sorting, keys must be unique and equally spaced.
- [`SeriesInput.value`](/foldy/docs/reference/forecast/SeriesInput/#member-value) — Finite numeric observation at this key. Resolve missing periods before fitting.
- [`SeriesInput.step`](/foldy/docs/reference/forecast/SeriesInput/#member-step) — Positive finite distance between adjacent keys, in the same units as `time`. Default `1`.
- [`SeriesInput.maxRows`](/foldy/docs/reference/forecast/SeriesInput/#member-maxRows) — Nonnegative safe integer. Without a cap, collection can consume all available memory. One extra row gives `Frame.OutputLimitExceeded` and no partial result.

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

## Behavior

`requires` names decoded columns. Select finite numeric `time` and `value` via field optics or expressions. Training sorts by time and requires unique keys spaced by `step` (positive and finite, default 1). Missing cells, duplicates or gaps give `InvalidObservation`.

## See also

- [How many copies of Relay?](/foldy/docs/forecast.md)

[`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`SeriesOptions`](/foldy/docs/reference/forecast/SeriesOptions.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L19)
