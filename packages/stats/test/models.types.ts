import { type Frame } from "@foldy/frame"
import { type Analysis, Stats } from "@foldy/stats"
import { Context, Effect, Schema } from "effect"
import { expectTypeOf } from "vitest"
import { Sales, SalesJson } from "../examples/sales.ts"

class Feed extends Context.Service<Feed, string>()("test/Feed") {}
type Training = { visitors: number; price: number; copies: number; day: string }
type Upcoming = { visitors: number; price: number; slot: string }

export function contract(
  sales: Frame<Training, "read", Feed>,
  upcoming: Frame<Upcoming, "schedule", Feed>,
  incomplete: Frame<{ visitors: number }, "read", Feed>,
  bad: Frame<{ visitors: string; price: number; copies: number }>,
  mixed: Frame<Upcoming | (Upcoming & { expectedSales: number })>,
  model: typeof Sales.Fitted.Type,
) {
  type Trained = Analysis<typeof model, "read", Feed>
  type Scored = Frame<Upcoming & { readonly expectedSales: number }, "schedule", Feed>
  type Active = Effect.Effect<Scored, never, Effect.Services<typeof Sales.Current>>
  expectTypeOf(Sales.fit(sales)).toEqualTypeOf<Trained>()
  expectTypeOf(sales.pipe(Sales.fit)).toEqualTypeOf<Trained>()
  expectTypeOf(sales.pipe(Stats.fit(Sales))).toEqualTypeOf<Trained>()
  expectTypeOf(Stats.fit(sales, Sales)).toEqualTypeOf<Trained>()
  const local = model.predict(upcoming)
  expectTypeOf(local).toEqualTypeOf<Scored>()
  expectTypeOf(upcoming.pipe(model.predict)).toEqualTypeOf<Scored>()
  expectTypeOf(upcoming.pipe(Stats.predict(model, { as: "expectedSales" }))).toEqualTypeOf<Scored>()
  expectTypeOf(Sales.predict(upcoming)).toEqualTypeOf<Active>()
  expectTypeOf(upcoming.pipe(Sales.predict)).toEqualTypeOf<Active>()
  expectTypeOf(Schema.decodeUnknownEffect(SalesJson)("{}")).toEqualTypeOf<Effect.Effect<typeof model, Schema.SchemaError>>()
  expectTypeOf<Effect.Success<typeof Sales.Current>>().toEqualTypeOf<typeof model>()
  expectTypeOf<keyof typeof model.coefficients>().toEqualTypeOf<"traffic" | "price">()

  // @ts-expect-error The label cannot be omitted when fitting.
  upcoming.pipe(Stats.fit(Sales))
  // @ts-expect-error Same check for the data-first overload.
  Stats.fit(upcoming, Sales)
  // @ts-expect-error Only training requires copies.
  Sales.fit(upcoming)
  // @ts-expect-error Both prediction methods require price.
  model.predict(incomplete)
  // @ts-expect-error The current model also needs price.
  Sales.predict(incomplete)
  // @ts-expect-error The output column is already present.
  model.predict(local)
  // @ts-expect-error The static method also rejects overwrites.
  Sales.predict(local)
  // @ts-expect-error Even one variant with an existing prediction would be overwritten.
  mixed.pipe(Sales.predict)
  // @ts-expect-error Same check when passing the fitted value explicitly.
  model.predict(mixed)
  // @ts-expect-error The functional API must also check every row variant.
  Stats.predict(model, mixed, { as: "expectedSales" })
  // @ts-expect-error The input needs decoded numbers.
  bad.pipe(Stats.fit(Sales))
  // @ts-expect-error A price is needed to score.
  incomplete.pipe(Stats.predict(model, { as: "score" }))
  // @ts-expect-error An existing column cannot be overwritten.
  upcoming.pipe(Stats.predict(model, { as: "slot" }))
  // @ts-expect-error The fitted predictor is called traffic, not visitors.
  Stats.estimate(model, { predictors: { visitors: 25, price: 20 } })
  // @ts-expect-error An untrained definition cannot be scored.
  upcoming.pipe(Stats.predict(Sales, { as: "score" }))

  Stats.Ols("test/Leak", {
    version: 1, requires: { visitors: Schema.Number }, trainOnly: { copies: Schema.Number },
    response: $ => $.copies,
    // @ts-expect-error Training-only inputs are invisible inside predictors.
    predictors: $ => ({ traffic: $.visitors, leaked: $.copies }),
  })
  const Other = Stats.Ols("test/Other", {
    version: 1, as: "expectedSales", requires: { visitors: Schema.Number, price: Schema.Number }, trainOnly: { copies: Schema.Number },
    response: $ => $.copies,
    predictors: $ => ({ traffic: $.visitors, price: $.price }),
    covariance: "HC3",
  })
  // @ts-expect-error Same column types, different definition.
  Other.Current.of(model)
}

class Orders extends Stats.Glm("test/Orders", {
  version: 1, family: "poisson",
  requires: { x: Schema.Number, hours: Schema.Number }, trainOnly: { sold: Schema.Number },
  predictors: $ => ({ volume: $.x }), exposure: $ => $.hours, response: $ => $.sold,
}) {}
class Clicks extends Stats.Glm("test/Clicks", {
  version: 1, family: "binomial", as: "probability",
  requires: { x: Schema.Number }, trainOnly: { clicked: Schema.Boolean },
  predictors: $ => ({ x: $.x }), response: $ => $.clicked,
}) {}
class Profile extends Stats.Pca("test/Profile", {
  version: 1, requires: { x: Schema.Number, y: Schema.Number }, trainOnly: { id: Schema.String },
  columns: $ => ({ a: $.x, b: $.y }), rowOrder: ["id"], axes: ["one", "two"],
}) {}

type Batch = { x: number; hours: number; y: number; slot: string }
type Sample = Batch & { sold: number; clicked: boolean; id: string }
export function otherModels(
  sample: Frame<Sample, "read", Feed>, batch: Frame<Batch, "unavailable">, partial: Frame<{ x: number }>,
  mixed: Frame<Batch | (Batch & { two: number })>,
  count: typeof Orders.Fitted.Type, profile: typeof Profile.Fitted.Type, click: typeof Clicks.Fitted.Type,
) {
  expectTypeOf(Orders.fit(sample)).toEqualTypeOf<Analysis<typeof count, "read", Feed>>()
  expectTypeOf(Stats.fit(sample, Clicks)).toEqualTypeOf<Analysis<typeof click, "read", Feed>>()
  expectTypeOf(sample.pipe(Stats.fit(Profile))).toEqualTypeOf<Analysis<typeof profile, "read", Feed>>()
  expectTypeOf(count.family).toEqualTypeOf<"poisson">()
  expectTypeOf(click.family).toEqualTypeOf<"binomial">()
  expectTypeOf(count.predict(batch)).toEqualTypeOf<Frame<Batch & Readonly<Record<"prediction", number>>, "unavailable">>()
  expectTypeOf(click.predict(batch)).toEqualTypeOf<Frame<Batch & Readonly<Record<"probability", number>>, "unavailable">>()
  const projected = batch.pipe(profile.project)
  expectTypeOf(projected).toEqualTypeOf<Frame<Batch & Readonly<Record<"one" | "two", number>>, "unavailable">>()
  expectTypeOf(Profile.project(batch)).toEqualTypeOf<Effect.Effect<typeof projected, never, Effect.Services<typeof Profile.Current>>>()
  expectTypeOf(profile.axes.one.loadings).toEqualTypeOf<Readonly<Record<"a" | "b", number>>>()
  expectTypeOf(Sales.Fitted.Encoded.id).toEqualTypeOf<"side-b/Sales">()
  expectTypeOf(Sales.Fitted.Encoded.version).toEqualTypeOf<1>()

  // @ts-expect-error Poisson exposure is a prediction input.
  count.predict(partial)
  // @ts-expect-error The order key is required to train only.
  Profile.fit(batch)
  // @ts-expect-error Projection needs every declared feature.
  Profile.project(partial)
  // @ts-expect-error Projected axes must be fresh.
  profile.project(projected)
  // @ts-expect-error Collisions also fail for the active version.
  Profile.project(projected)
  mixed.pipe(Stats.project(profile, { axes: ["one"] }))
  // @ts-expect-error One row variant already contains the second axis.
  mixed.pipe(Stats.project(profile, { axes: ["two"] }))
  // @ts-expect-error The default projection adds both axes.
  Profile.project(mixed)
  // @ts-expect-error No exposure on binomial models.
  Stats.estimate(click, { predictors: { x: 2 }, exposure: 5 })
  // @ts-expect-error Type of label must match the family.
  Stats.Glm("test/Bad", { version: 1, family: "poisson", requires: { x: Schema.Number }, trainOnly: { label: Schema.Boolean }, response: $ => $.label, predictors: $ => ({ x: $.x }) })
  Stats.Glm("test/Leak", {
    version: 1, family: "poisson", requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
    // @ts-expect-error Exposure is unavailable if it is only recorded during training.
    exposure: $ => $.y,
    response: $ => $.y, predictors: $ => ({ x: $.x }),
  })
  Stats.Pca("test/Leak", {
    version: 1, requires: { x: Schema.Number }, trainOnly: { id: Schema.Number },
    // @ts-expect-error Ordering fields from trainOnly cannot leak into columns.
    columns: $ => ({ x: $.id }),
    // @ts-expect-error Order by a declared column.
    rowOrder: ["missing"], axes: ["pc"],
  })
  Stats.Ols("test/Repeat", {
    version: 1, requires: { x: Schema.Number },
    // @ts-expect-error A column cannot be both required and training-only.
    trainOnly: { x: Schema.Number },
    response: $ => $.x, predictors: $ => ({ x: $.x }),
  })
}
