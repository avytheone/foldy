import { type Executor, Frame, type FrameError } from "@foldy/frame"
import { type Correlation, type Description, type DistributionFit, type Matrix, Stats, type StatsError, type TTestResult } from "@foldy/stats"
import { Context, Effect } from "effect"
import { expectTypeOf } from "vitest"

class Feed extends Context.Service<Feed, string>()("test/AnalysisFeed") {}
type Row = { x: number | null; y: number; z?: number; member: boolean; title: string }
type Result<B> = Effect.Effect<B, "offline" | FrameError | StatsError, Feed | Executor>

export function contracts(frame: Frame<Row, "offline", Feed>) {
  expectTypeOf(Stats.describe(frame, { value: $ => $.x })).toEqualTypeOf<Result<Description>>()
  expectTypeOf(frame.pipe(Stats.describe({ value: $ => $.z }))).toEqualTypeOf<Result<Description>>()
  const interval = frame.pipe(Stats.bootstrapMean({ value: $ => $.x, clusterBy: $ => $.member }))
  expectTypeOf(interval).toEqualTypeOf<Result<import("@foldy/stats").FrameBootstrapMeanResult>>()
  const direct = Stats.bootstrapMean(frame, { value: $ => $.x, clusterBy: $ => $.title })
  expectTypeOf(direct).toEqualTypeOf<typeof interval>()
  expectTypeOf(frame.pipe(Stats.fitDistribution({ family: "poisson", value: $ => $.x })))
    .toEqualTypeOf<Result<DistributionFit<"poisson">>>()
  expectTypeOf(Stats.fitDistribution(frame, { family: "bernoulli", value: $ => $.member }))
    .toEqualTypeOf<Result<DistributionFit<"bernoulli">>>()
  // @ts-expect-error Boolean observations are only accepted for a Bernoulli fit.
  Stats.fitDistribution(frame, { family: "normal", value: $ => $.member })
  expectTypeOf(frame.pipe(Stats.correlation({ x: $ => $.x.mul(2), y: $ => $.y }))).toEqualTypeOf<Result<Correlation>>()
  expectTypeOf(Stats.pairedTTest(frame, { x: $ => $.x, y: $ => $.y })).toEqualTypeOf<Result<TTestResult>>()
  const matrix = frame.pipe(Stats.correlationMatrix({ columns: $ => ({ days: $.x, sales: $.y }) }))
  expectTypeOf(matrix).toEqualTypeOf<Result<Matrix<"days" | "sales", number | null>>>()
  const cov = Stats.covarianceMatrix(frame, { columns: $ => ({ x: $.x, z: $.z }) })
  expectTypeOf(cov).toEqualTypeOf<Result<Matrix<"x" | "z", number>>>()
  // @ts-expect-error A text field is not a measurement.
  frame.pipe(Stats.tTest({ value: $ => $.title }))
  // @ts-expect-error Select a boolean group membership, not a string.
  Stats.independentTTest(frame, { value: $ => $.y, group: $ => $.title })
  // @ts-expect-error Fields are scoped to this frame's row type.
  Stats.describe(frame, { value: $ => $.missing })
  // @ts-expect-error A raw value is not a Frame expression.
  frame.pipe(Stats.correlation({ x: $ => $.x, y: () => 1 }))
  // @ts-expect-error Both coordinates are required for matched rows.
  frame.pipe(Stats.pairedTTest({ x: $ => $.x }))
  // @ts-expect-error The selected features must be numerical.
  Stats.correlationMatrix(frame, { columns: $ => ({ a: $.x, b: $.member }) })
}
