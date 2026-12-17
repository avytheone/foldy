import type { Frame } from "@foldy/frame"
import { Effect } from "effect"
import { dual } from "effect/Function"
import { Distribution, type ContinuousDistribution, type DiscreteDistribution } from "./distribution.ts"
import { calculation, fail, result, StatsError } from "./error.ts"
import { moments, sum } from "./internal/numbers.ts"
import { betaParameters, gammaParameters, weibullParameters } from "./internal/shape.ts"
import type { FieldRow, Focus, Selector, WithFields } from "./internal/columns.ts"
import { type Analysis, atLeast, effectStatistic, type SampleOptions, type SampleSize } from "./internal/sample.ts"

interface Parameters {
  normal: { readonly mean: number; readonly stdDev: number }
  logNormal: { readonly meanLog: number; readonly stdDevLog: number }
  exponential: { readonly rate: number }
  gamma: { readonly shape: number; readonly rate: number }
  beta: { readonly alpha: number; readonly beta: number }
  weibull: { readonly shape: number; readonly scale: number }
  poisson: { readonly rate: number }
  bernoulli: { readonly probability: number }
}
export type FitFamily = keyof Parameters
export interface FitDistributionOptions<A extends object, F extends FitFamily> extends SampleOptions {
  readonly family: F
  readonly value: Selector<A, NoInfer<F> extends "bernoulli" ? number | boolean : number>
}
export type DistributionFit<F extends FitFamily = FitFamily> = {
  [K in F]: SampleSize & {
    readonly family: K
    readonly distribution: K extends "poisson" | "bernoulli" ? DiscreteDistribution : ContinuousDistribution
    readonly parameters: Parameters[K]
    readonly logLikelihood: number
    readonly aic: number
    readonly bic: number
  }
}[F]

function estimate(family: Exclude<FitFamily, "weibull">, values: number[]) {
  if (family === "gamma") return gammaParameters(values)
  if (family === "beta") return betaParameters(values)
  const totals = moments(family === "logNormal" ? values.map(Math.log) : values)
  const mean = totals.mean()!
  if (family === "bernoulli") return { family, probability: mean } as const
  if (family === "poisson") return { family, rate: mean } as const
  if (family === "exponential") {
    if (mean === 0) fail("ConstantSample", "All waiting times are zero. There is no finite rate estimate.")
    return { family, rate: result(1 / mean, "Rate") } as const
  }
  const sd = totals.stdDev(0)!
  if (sd === 0) fail("ConstantSample", "Maximum likelihood needs positive spread for this family")
  return family === "normal" ? { family, mean, stdDev: sd } as const
    : { family, meanLog: mean, stdDevLog: sd } as const
}

const kinds = {
  normal: "number", logNormal: "positive", exponential: "nonnegative", gamma: "positive", weibull: "positive",
  beta: "fraction", poisson: "count", bernoulli: "binary",
} as const
type Sample = SampleSize & { data: { value: Array<number | boolean> } }

function fit(family: FitFamily) {
  return ({ n, dropped, data }: Sample) => Effect.gen(function*(): Effect.fn.Return<DistributionFit, StatsError> {
    const values = data.value.map(Number)
    yield* calculation(() => {
      atLeast(n, 1, "Maximum likelihood estimation")
      if ((family === "gamma" || family === "weibull" || family === "beta") && values.every(x => x === values[0])) {
        fail("ConstantSample", "Shape estimation requires variation in the sample")
      }
    })
    const p = family === "weibull" ? yield* weibullParameters(values) : yield* calculation(() => estimate(family, values))
    const metrics = (law: ContinuousDistribution | DiscreteDistribution, count: number) => calculation(() => {
      const log = law.kind === "continuous" ? law.logPdf : law.logPmf
      const logLikelihood = result(sum(n, i => log(values[i]!)), "Log likelihood")
      return { n, dropped, logLikelihood, aic: 2 * count - 2 * logLikelihood, bic: Math.log(n) * count - 2 * logLikelihood }
    })
    switch (p.family) {
      case "normal": {
        const distribution = yield* Distribution.normal(p)
        return { ...yield* metrics(distribution, 2), family: p.family, parameters: { mean: p.mean, stdDev: p.stdDev }, distribution }
      }
      case "logNormal": {
        const distribution = yield* Distribution.logNormal(p)
        return { ...yield* metrics(distribution, 2), family: p.family, parameters: { meanLog: p.meanLog, stdDevLog: p.stdDevLog }, distribution }
      }
      case "exponential": {
        const distribution = yield* Distribution.exponential(p)
        return { ...yield* metrics(distribution, 1), family: p.family, parameters: { rate: p.rate }, distribution }
      }
      case "gamma": {
        const distribution = yield* Distribution.gamma(p)
        return { ...yield* metrics(distribution, 2), family: p.family, parameters: { shape: p.shape, rate: p.rate }, distribution }
      }
      case "beta": {
        const distribution = yield* Distribution.beta(p)
        return { ...yield* metrics(distribution, 2), family: p.family, parameters: { alpha: p.alpha, beta: p.beta }, distribution }
      }
      case "weibull": {
        const distribution = yield* Distribution.weibull(p)
        return { ...yield* metrics(distribution, 2), family: p.family, parameters: { shape: p.shape, scale: p.scale }, distribution }
      }
      case "poisson": {
        const distribution = yield* Distribution.poisson(p)
        return { ...yield* metrics(distribution, 1), family: p.family, parameters: { rate: p.rate }, distribution }
      }
      case "bernoulli": {
        const distribution = yield* Distribution.bernoulli(p)
        return { ...yield* metrics(distribution, 1), family: p.family, parameters: { probability: p.probability }, distribution }
      }
    }
  })
}

/** Maximum likelihood on the specified support. Reuse the same distribution API after estimation. */
export const fitDistribution: {
  <A extends object, F extends FitFamily>(options: WithFields<FitDistributionOptions<A, F>>):
    <E, R>(input: Frame<A, E, R>) => Analysis<DistributionFit<F>, E, R>
  <F extends FitFamily, V extends Focus<number | null | (NoInfer<F> extends "bernoulli" ? boolean : never)>>(
    options: SampleOptions & { readonly family: F; readonly value: V },
  ): <E, R>(input: Frame<FieldRow<V>, E, R>) => Analysis<DistributionFit<F>, E, R>
  <A extends object, E, R, F extends FitFamily>(input: Frame<A, E, R>, options: WithFields<FitDistributionOptions<NoInfer<A>, F>>):
    Analysis<DistributionFit<F>, E, R>
} = dual(2, <A extends object, E, R>(
  input: Frame<A, E, R>, options: WithFields<FitDistributionOptions<A, FitFamily>>,
) => {
  const family = options?.family
  if (!Object.hasOwn(kinds, family)) return Effect.fail(new StatsError({ reason: "InvalidArgument", message: "Unknown distribution family" }))
  return effectStatistic("fitDistribution", { value: kinds[family] }, () => fit(family))(input, options)
})
