# orderedSeries

`@foldy/stats/adapter` · function

Sort paired time keys and measurements together without mutating either array. Duplicate or irregular adjacent keys throw `InvalidObservation`. Empty input yields two empty arrays.

```ts
import { orderedSeries } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { orderedSeries } from "@foldy/stats/adapter"

const days = orderedSeries([3, 1, 2], [12, 9, 10], 1)
console.log(JSON.stringify(days))
```

Expected output

```json
{"time":[1,2,3],"value":[9,10,12]}
```

## Behavior

Pass complete, finite arrays of equal length and a positive finite step. The helper assumes these checks were already done by the sample reader.

## TypeScript

```ts
(time: readonly number[], value: readonly number[], step: number): { time: number[]; value: number[]; }
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`spaced`](/foldy/docs/reference/stats/adapter/spaced.md) · [`Stats.autocorrelation`](/foldy/docs/reference/stats/Stats.autocorrelation.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/time.ts#L11)
