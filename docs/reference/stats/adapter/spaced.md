# spaced

`@foldy/stats/adapter` · function

Check one increasing time step with a rounding tolerance based on the original series start and neighboring keys. Tolerance is capped at one quarter of a step. Repeated keys always return false.

```ts
import { spaced } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { spaced } from "@foldy/stats/adapter"

const ok = spaced(0.2, 0.1 + 0.2, 0.1, 0)
console.log(JSON.stringify(ok))
```

Expected output

```json
true
```

## TypeScript

```ts
(previous: number, current: number, step: number, origin: number): boolean
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`orderedSeries`](/foldy/docs/reference/stats/adapter/orderedSeries.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/time.ts#L5)
