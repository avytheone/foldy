# Stats

`@foldy/stats` · namespace

Functions for analyzing a frame, testing hypotheses and fitting statistical models. Begin with the measurement and the unit of observation.

```ts
import { Stats } from "@foldy/stats"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Column, type Statistic, type Description, type DescribeOptions } from "@foldy/stats"

const Row = Schema.Struct({ x: Schema.Number })
const field = Frame.field(Row, "x")
const value: Column<typeof Row.Type, number> = field
const engine: Stats.Engine<"describe"> = Stats
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const describe: Statistic<{ value: "number" }, DescribeOptions, Description> =
  engine.describe
const read = describe(data, { value }).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify((await Effect.runPromise(read)).mean))
```

Expected output

```json
2
```

## Behavior

Most analyses return an `Analysis` Effect. `Stats.histogram` builds a group expression. `Stats.Ols`, `Stats.Glm` and `Stats.Pca` declare model classes. Scoring an explicit fitted model with `Stats.predict` or `Stats.project` returns a lazy frame.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

[`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Stats.empirical`](/foldy/docs/reference/stats/Stats.empirical.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md) · [`Stats.correlationMatrix`](/foldy/docs/reference/stats/Stats.correlationMatrix.md) · [`Stats.covarianceMatrix`](/foldy/docs/reference/stats/Stats.covarianceMatrix.md) · [`Stats.tTest`](/foldy/docs/reference/stats/Stats.tTest.md) · [`Stats.pairedTTest`](/foldy/docs/reference/stats/Stats.pairedTTest.md) · [`Stats.independentTTest`](/foldy/docs/reference/stats/Stats.independentTTest.md) · [`Stats.binomialTest`](/foldy/docs/reference/stats/Stats.binomialTest.md) · [`Stats.chiSquareTest`](/foldy/docs/reference/stats/Stats.chiSquareTest.md) · [`Stats.fisherExact`](/foldy/docs/reference/stats/Stats.fisherExact.md) · [`Stats.mannWhitney`](/foldy/docs/reference/stats/Stats.mannWhitney.md) · [`Stats.wilcoxon`](/foldy/docs/reference/stats/Stats.wilcoxon.md) · [`Stats.anova`](/foldy/docs/reference/stats/Stats.anova.md) · [`Stats.kruskalWallis`](/foldy/docs/reference/stats/Stats.kruskalWallis.md) · [`Stats.jarqueBera`](/foldy/docs/reference/stats/Stats.jarqueBera.md) · [`Stats.kolmogorovSmirnov`](/foldy/docs/reference/stats/Stats.kolmogorovSmirnov.md) · [`Stats.autocorrelation`](/foldy/docs/reference/stats/Stats.autocorrelation.md) · [`Stats.adjustPValues`](/foldy/docs/reference/stats/Stats.adjustPValues.md) · [`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Stats.Glm`](/foldy/docs/reference/stats/Stats.Glm-model.md) · [`Stats.Pca`](/foldy/docs/reference/stats/Stats.Pca-model.md) · [`Stats.fit`](/foldy/docs/reference/stats/Stats.fit.md) · [`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md) · [`Stats.olsInfluence`](/foldy/docs/reference/stats/Stats.olsInfluence.md) · [`Stats.glm`](/foldy/docs/reference/stats/Stats.glm.md) · [`Stats.contrast`](/foldy/docs/reference/stats/Stats.contrast.md) · [`Stats.wald`](/foldy/docs/reference/stats/Stats.wald.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Stats.predict`](/foldy/docs/reference/stats/Stats.predict.md) · [`Stats.histogram`](/foldy/docs/reference/stats/Stats.histogram.md) · [`Stats.bootstrapMean`](/foldy/docs/reference/stats/Stats.bootstrapMean.md) · [`Stats.pca`](/foldy/docs/reference/stats/Stats.pca.md) · [`Stats.project`](/foldy/docs/reference/stats/Stats.project.md) · [`Stats.Engine`](/foldy/docs/reference/stats/Stats.Engine.md)

## See also

- [Statistics API](/foldy/docs/stats-api.md)

[`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Stats.tTest`](/foldy/docs/reference/stats/Stats.tTest.md) · [`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Distribution`](/foldy/docs/reference/stats/Distribution.md) · [`Forecast`](/foldy/docs/reference/forecast/Forecast.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/index.ts#L43)
