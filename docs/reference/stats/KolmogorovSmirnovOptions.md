# KolmogorovSmirnovOptions

`@foldy/stats` · type

Pass a constructed continuous law, such as the result obtained by yielding `Distribution.normal()`. A discrete law yields `InvalidArgument`.

```ts
import type { KolmogorovSmirnovOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface KolmogorovSmirnovOptions {
    readonly distribution: ContinuousDistribution;
}
```

- [`KolmogorovSmirnovOptions.distribution`](/foldy/docs/reference/stats/KolmogorovSmirnovOptions/#member-distribution) — Specify a continuous reference distribution in advance. Estimating it on the tested observations invalidates the usual calibration.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Distribution, Stats, type KolmogorovSmirnovOptions, type KolmogorovSmirnovResult,
} from "@foldy/stats"

const data = Frame.fromRows([{ x: -1 }, { x: 0 }, { x: 1 }])
const read = Effect.gen(function* () {
  const law: KolmogorovSmirnovOptions = { distribution: yield* Distribution.normal() }
  return yield* Stats.kolmogorovSmirnov(data, { value: $ => $.x, ...law })
})
const result: KolmogorovSmirnovResult =
  await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify([result.method, result.ties]))
```

Expected output

```json
["asymptotic",false]
```

## See also

- [Which week moved the line?](/foldy/docs/diagnostics.md)

[`Stats.kolmogorovSmirnov`](/foldy/docs/reference/stats/Stats.kolmogorovSmirnov.md) · [`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`Distribution.normal`](/foldy/docs/reference/stats/Distribution.normal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/diagnostics.ts#L10)
