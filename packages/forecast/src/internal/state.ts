import { Schema } from "effect"

const finite = Schema.Finite
const weight = finite.check(Schema.isBetween({ minimum: 0, maximum: 1 }))
const vector = Schema.Array(finite)
const level = { level: finite }
const trend = { beta: weight, damping: weight, slope: finite }

export const parameters = Schema.Union([
  Schema.Struct({ method: Schema.Literal("mean"), ...level }),
  Schema.Struct({ method: Schema.Literal("movingAverage"), ...level, window: Schema.Int }),
  Schema.Struct({ method: Schema.Literal("naive"), last: finite }),
  Schema.Struct({ method: Schema.Literal("drift"), last: finite, slope: finite }),
  Schema.Struct({ method: Schema.Literal("seasonalNaive"), cycle: vector }),
  Schema.Struct({ method: Schema.Literal("ses"), ...level, alpha: weight }),
  Schema.Struct({ method: Schema.Literal("holt"), ...level, alpha: weight, ...trend }),
  Schema.Struct({ method: Schema.Literal("holtWinters"), ...level, alpha: weight, ...trend, gamma: weight, season: vector }),
  Schema.Struct({
    method: Schema.Literal("arima"), intercept: finite, ar: vector, ma: vector,
    observations: vector, innovations: vector, anchors: vector,
  }),
])

export type Parameters = typeof parameters.Type
export interface Estimate {
  readonly parameters: Parameters
  /** One-step innovation scale, null when the history has no residual degrees of freedom. */
  readonly residualStdError: number | null
}

export interface Trained extends Estimate {
  readonly n: number
  readonly lastTime: number
  readonly step: number
}

export function freeze(estimate: Trained): Trained {
  for (const v of Object.values(estimate.parameters)) if (Array.isArray(v)) Object.freeze(v)
  Object.freeze(estimate.parameters)
  return Object.freeze(estimate)
}
