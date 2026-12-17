import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import {
  type Analysis, type BootstrapMeanResult, type Correlation, type Description, type DistributionFit,
  type FitDistributionOptions, type FitFamily, type FrameBootstrapMeanResult, type GlmFamily, type GlmFit, type GlmOptions,
  type Matrix, type OlsFit, type OlsInfluence, type OlsOptions,
  type PcaFit, type PcaOptions, type Scored, Stats, type StatsError, type WithFields,
} from "@foldy/stats"
import { Context, type Effect, Schema } from "effect"
import { expectTypeOf } from "vitest"

const Offer = Schema.Struct({
  price: Schema.NullOr(Schema.Number), copies: Schema.Int, visitors: Schema.Number, id: Schema.String, member: Schema.Boolean,
}).pipe(Selection.withOptics)
type Row = typeof Offer.Type
const price = Offer.optic($ => $.price)
const copies = Offer.optic("copies")
const visitors = Frame.field(Offer, "visitors")
const id = Offer.optic("id")
const member = Offer.optic("member")

// Each operation can live outside the pipe. A smaller source only needs the fields it reads.
const describe = Stats.describe(price)
const complete = Stats.describe({ value: price, missing: "fail" })
const pair = Stats.correlation({ x: price, y: copies })
const matrix = Stats.correlationMatrix({ columns: { list: price, copies } })
const interval = Stats.bootstrapMean({ value: price, clusterBy: id })
const fit = Stats.ols({ response: copies, predictors: { list: price, visitors } })
const rates = Stats.glm({ family: "poisson", response: copies, exposure: visitors, predictors: { price } })
const diagnostics = Stats.olsInfluence({ key: id, response: copies, predictors: { price } })
const profile = Stats.pca({ columns: { copies, traffic: visitors }, rowOrder: [id], axes: ["volume"] })
const distribution = Stats.fitDistribution({ family: "bernoulli", value: member })

class Feed extends Context.Service<Feed, string>()("test/FieldFeed") {}
type Result<B> = Analysis<B, "offline", Feed>

export function contracts(input: Frame<Row, "offline", Feed>, rows: readonly Row[], settings: OlsOptions<Row, "price">) {
  const prices = input.pipe(Frame.select(price))
  const selected = input.pipe(Frame.select(Selection.where(copies.when(n => n.gt(0))).select(price, copies)))
  expectTypeOf(prices.pipe(describe)).toEqualTypeOf<Result<Description>>()
  expectTypeOf(prices.pipe(complete)).toEqualTypeOf<Result<Description>>()
  expectTypeOf(Stats.describe(prices, price)).toEqualTypeOf<Result<Description>>()
  expectTypeOf(selected.pipe(pair)).toEqualTypeOf<Result<Correlation>>()
  expectTypeOf(selected.pipe(Stats.correlation({ x: price, y: $ => $.copies.mul(2) }))).toEqualTypeOf<Result<Correlation>>()
  expectTypeOf(Stats.correlation(input, { x: price.read, y: copies })).toEqualTypeOf<Result<Correlation>>()
  expectTypeOf(selected.pipe(matrix)).toEqualTypeOf<Result<Matrix<"list" | "copies", number | null>>>()
  expectTypeOf(Stats.covarianceMatrix(input, { columns: { price, net: $ => $.copies.mul(2) } }))
    .toEqualTypeOf<Result<Matrix<"price" | "net", number>>>()
  expectTypeOf(input.pipe(interval)).toEqualTypeOf<Result<FrameBootstrapMeanResult>>()
  expectTypeOf(interval([{ price: 18, id: "s" }])).toEqualTypeOf<Effect.Effect<BootstrapMeanResult, StatsError>>()
  expectTypeOf(input.pipe(fit)).toEqualTypeOf<Result<OlsFit<Row, "list" | "visitors">>>()
  expectTypeOf(input.pipe(rates)).toEqualTypeOf<Result<GlmFit<Row, "price", "poisson">>>()
  expectTypeOf(input.pipe(Stats.glm({ family: "poisson", response: copies, exposure: visitors, predictors: { price } })))
    .toEqualTypeOf<Result<GlmFit<Row, "price", "poisson">>>()
  expectTypeOf(Stats.glm(input, { family: "binomial", response: member, predictors: { traffic: visitors } }))
    .toEqualTypeOf<Result<GlmFit<Row, "traffic", "binomial">>>()
  expectTypeOf(input.pipe(Stats.glm({
    family: "poisson", response: copies, exposure: $ => $.visitors, predictors: { price, traffic: $ => $.visitors.mul(2) },
  }))).toEqualTypeOf<Result<GlmFit<Row, "price" | "traffic", "poisson">>>()
  expectTypeOf(Stats.glm(input, { family: "binomial", response: member, predictors: $ => ({ traffic: $.visitors }) }))
    .toEqualTypeOf<Result<GlmFit<Row, "traffic", "binomial">>>()
  expectTypeOf(input.pipe(diagnostics)).toEqualTypeOf<Result<OlsInfluence<Row, "price", string>>>()
  expectTypeOf(input.pipe(profile)).toEqualTypeOf<Result<PcaFit<Row, "copies" | "traffic", "volume">>>()
  expectTypeOf(input.pipe(distribution)).toEqualTypeOf<Result<DistributionFit<"bernoulli">>>()
  const options = { response: copies, predictors: { price } } satisfies WithFields<OlsOptions<Row, "price">>
  expectTypeOf(Stats.ols(input, options)).toEqualTypeOf<Result<OlsFit<Row, "price">>>()
  const coordinates = { columns: { copies }, rowOrder: [id], axes: ["volume"] } satisfies WithFields<PcaOptions<Row, "copies", "volume">>
  expectTypeOf(input.pipe(Stats.pca(coordinates))).toEqualTypeOf<Result<PcaFit<Row, "copies", "volume">>>()
  // Existing option annotations still expose callable callbacks.
  Stats.ols(input, { response: $ => settings.response($), predictors: $ => settings.predictors($) })

  // @ts-expect-error The frame no longer has copies.
  prices.pipe(pair)
  // @ts-expect-error The same name with an incompatible decoded type cannot be read.
  describe(Frame.fromRows([{ price: "18" }]))
  // @ts-expect-error This model also requires its exposure.
  selected.pipe(rates)
  // @ts-expect-error A numerical optic cannot be used as a boolean group.
  Stats.independentTTest(input, { value: price, group: copies })
  // @ts-expect-error A categorical optic is not a measurement.
  Stats.describe(id)
  // @ts-expect-error Neither form accepts a text field as a numerical value.
  Stats.describe(input, id)
  // @ts-expect-error Both coordinates must be numerical even without a frame.
  Stats.correlation({ x: price, y: id })
  // @ts-expect-error A bare field cannot supply the required reference distribution.
  Stats.kolmogorovSmirnov(price)
  // @ts-expect-error Misspelled options must not be inferred as more field roles.
  Stats.describe({ value: price, mising: "fail" })
  // @ts-expect-error The Bernoulli exception is not available for a normal fit.
  Stats.fitDistribution({ family: "normal", value: member })
  // @ts-expect-error Raw arrays cannot drop incomplete observations.
  interval(rows)
  // @ts-expect-error PCA requires complete measurements.
  Stats.pca(input, { columns: { price }, axes: ["pc"], rowOrder: [id] })
  // @ts-expect-error No nullable ordering key.
  Stats.pca(input, { columns: { copies }, axes: ["pc"], rowOrder: [price] })
  // @ts-expect-error A price is not a predictor on a frame containing only copies.
  Stats.ols(input.pipe(Frame.select(copies)), { response: copies, predictors: { price } })
  // @ts-expect-error Exposure is specific to Poisson models.
  Stats.glm({ family: "binomial", response: member, predictors: { price }, exposure: copies })
  // @ts-expect-error Poisson observations cannot be boolean.
  Stats.glm({ family: "poisson", response: member, predictors: { price } })
  // @ts-expect-error A lens does not describe a query field.
  Stats.describe(input, { value: price.lens })
}

export function generic<A extends object, K extends string, G extends GlmFamily, F extends FitFamily>(
  input: Frame<A, "offline", Feed>, options: GlmOptions<A, K, G>, fields: WithFields<GlmOptions<A, K, G>>,
  fit: FitDistributionOptions<A, F>,
) {
  const callbacks: Result<GlmFit<A, K, G>> = Stats.glm(input, options)
  const model: Result<GlmFit<A, K, G>> = input.pipe(Stats.glm(fields))
  const distribution: Result<DistributionFit<F>> = Stats.fitDistribution(input, fit)
  return [callbacks, model, distribution] as const
}

export function rebinding(
  model: OlsFit<{ x: number }, "x">, pca: PcaFit<{ x: number }, "x", "pc">,
  input: Frame<Row, "offline", Feed>, collision: Frame<Row & { score: string; pc: number }>,
) {
  const score = Stats.predict(model, { as: "score", predictors: { x: copies } })
  const project = Stats.project(pca, { axes: ["pc"], columns: { x: copies } })
  expectTypeOf(input.pipe(score)).toEqualTypeOf<Frame<Scored<Row, "score">, "offline", Feed>>()
  expectTypeOf(input.pipe(project)).toEqualTypeOf<Frame<Scored<Row, "pc">, "offline", Feed>>()
  // @ts-expect-error A forecast cannot overwrite a column.
  score(collision)
  // @ts-expect-error An axis cannot overwrite a column.
  project(collision)
  // @ts-expect-error Rebinding must retain the fitted feature name.
  Stats.predict(model, { as: "score", predictors: { copies } })
  // @ts-expect-error No additional features.
  Stats.project(pca, { axes: ["pc"], columns: { x: copies, visitors } })
  // @ts-expect-error The model has no exposure.
  Stats.predict(model, { as: "score", predictors: { x: copies }, exposure: price })
  // @ts-expect-error The replacement column must exist.
  score(input.pipe(Frame.select(price)))
}
