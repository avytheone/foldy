# SeriesOptions

`@foldy/forecast` · type

The callback-only series configuration. Use this type when downstream code calls both selectors. `maxRows` limits the entire history, including in backtests.

```ts
import type { SeriesOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface SeriesOptions<C extends ColumnSchemas> {
    readonly requires: C;
    readonly time: Selector<RequiredColumns<C>, number>;
    readonly value: Selector<RequiredColumns<C>, number>;
    readonly step?: number;
    readonly maxRows?: number;
}
```

- [`SeriesOptions.requires`](/foldy/docs/reference/forecast/SeriesOptions/#member-requires) — Describe decoded input columns. Validate external rows at the source.
- [`SeriesOptions.time`](/foldy/docs/reference/forecast/SeriesOptions/#member-time) — Finite numeric key. After sorting, keys must be unique and equally spaced.
- [`SeriesOptions.value`](/foldy/docs/reference/forecast/SeriesOptions/#member-value) — Finite numeric observation at this key. Resolve missing periods before fitting.
- [`SeriesOptions.step`](/foldy/docs/reference/forecast/SeriesOptions/#member-step) — Positive finite distance between adjacent keys, in the same units as `time`. Default `1`.
- [`SeriesOptions.maxRows`](/foldy/docs/reference/forecast/SeriesOptions/#member-maxRows) — Nonnegative safe integer. Without a cap, collection can consume all available memory. One extra row gives `Frame.OutputLimitExceeded` and no partial result.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import type { SeriesOptions } from "@foldy/forecast"

const Row = Schema.Struct({ day: Schema.Number, units: Schema.Number })
const daily = {
  requires: Row.fields,
  time: $ => $.day, value: $ => $.units,
} satisfies SeriesOptions<typeof Row.fields>

const data = Frame.fromRows([{ day: 2, units: 7 }, { day: 1, units: 4 }])
const preview = data.pipe(
  Frame.orderBy($ => [daily.time($).asc()]),
  Frame.select($ => ({ observed: daily.value($) })),
)
const run = Frame.collect(preview).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Expected output

```json
[{"observed":4},{"observed":7}]
```

## Behavior

Use `SeriesInput` for a mixture of fields and functions. Both configurations require finite numeric observations, unique numeric keys and a fixed positive step (default 1).

Fitting uses the frame executor for the projection and keeps the selected history in memory. `maxRows` has no default cap. Exceeding it gives `Frame.OutputLimitExceeded`. An empty or short history gives `InsufficientData`. Errors and requirements of the source are preserved.

## See also

- [How many copies of Relay?](/foldy/docs/forecast.md)

[`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`SeriesInput`](/foldy/docs/reference/forecast/SeriesInput.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md) · [`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L5)
