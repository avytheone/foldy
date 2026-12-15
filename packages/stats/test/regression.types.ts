import type { Frame } from "@foldy/frame"
import { type Analysis, type GlmFit, type OlsFit, type OlsInfluence, Stats } from "@foldy/stats"
import { Context } from "effect"
import { expectTypeOf } from "vitest"

class Feed extends Context.Service<Feed, string>()("test/RegressionFeed") {}
type Training = { sales: number; visitors: number | null; price: number; member: boolean }
type NewRow = { people: number; cost: number }
type Model = OlsFit<Training, "traffic" | "price">
export function contract(input: Frame<Training, "offline", Feed>, fit: Model, future: Frame<NewRow, "error", Feed>) {
  const first = Stats.ols(input, { response: $ => $.sales, predictors: $ => ({ traffic: $.visitors, price: $.price }) })
  expectTypeOf(first).toEqualTypeOf<Analysis<Model, "offline", Feed>>()
  const last = input.pipe(Stats.ols({ response: $ => $.sales, predictors: $ => ({ traffic: $.visitors, price: $.price }) }))
  expectTypeOf(last).toEqualTypeOf<typeof first>()
  const checked = input.pipe(Stats.olsInfluence({ key: $ => $.sales, response: $ => $.sales, predictors: $ => ({ price: $.price }) }))
  expectTypeOf(checked).toEqualTypeOf<Analysis<OlsInfluence<Training, "price", number>, "offline", Feed>>()
  const glm = input.pipe(Stats.glm({ family: "binomial", response: $ => $.member, predictors: $ => ({ traffic: $.visitors }) }))
  expectTypeOf(glm).toEqualTypeOf<Analysis<GlmFit<Training, "traffic", "binomial">, "offline", Feed>>()
  const rates = Stats.glm(input, {
    family: "poisson", response: $ => $.sales, predictors: $ => ({ price: $.price }), exposure: $ => $.visitors,
  })
  expectTypeOf(rates).toEqualTypeOf<Analysis<GlmFit<Training, "price", "poisson">, "offline", Feed>>()
  // @ts-expect-error Exposure requires a log link.
  Stats.glm(input, { family: "binomial", response: $ => $.member, predictors: $ => ({ price: $.price }), exposure: $ => $.visitors })
  // @ts-expect-error An exposure multiplier has no meaning in a Gaussian prediction.
  Stats.estimate(fit, { predictors: { traffic: 12, price: 4 }, exposure: 2 })
  // @ts-expect-error Rebinding rejects exposure for classical least squares.
  Stats.predict(fit, future, { as: "score", predictors: $ => ({ traffic: $.people, price: $.cost }), exposure: $ => $.people })
  const rebound = future.pipe(Stats.predict(fit, { as: "score", predictors: $ => ({ traffic: $.people, price: $.cost }) }))
  expectTypeOf(rebound).toEqualTypeOf<Frame<NewRow & Readonly<Record<"score", number>>, "error", Feed>>()
  expectTypeOf(input.pipe(Stats.predict(fit, { as: "fitted" }))).toEqualTypeOf<
    Frame<Training & Readonly<Record<"fitted", number>>, "offline", Feed>
  >()
  // @ts-expect-error Scoring without rebinding requires a compatible input.
  future.pipe(Stats.predict(fit, { as: "next" }))
  // @ts-expect-error Predictor names are fixed at training.
  Stats.estimate(fit, { predictors: { people: 1, price: 2 } })
  // @ts-expect-error There is no coefficient called visitors.
  Stats.contrast(fit, { weights: { visitors: 1 } })
  // @ts-expect-error All restrictions must use fitted coefficient names.
  Stats.wald(fit, [{ weights: { traffic: 1 } }, { weights: { other: 2 } }])
  // @ts-expect-error A Poisson observation must be numeric.
  Stats.glm(input, { family: "poisson", response: $ => $.member, predictors: $ => ({ y: $.price }) })
  // @ts-expect-error Rebinding requires all predictors.
  future.pipe(Stats.predict(fit, { as: "x", predictors: $ => ({ traffic: $.people }) }))
  // @ts-expect-error Existing fields cannot be overwritten.
  input.pipe(Stats.predict(fit, { as: "sales" }))
}
