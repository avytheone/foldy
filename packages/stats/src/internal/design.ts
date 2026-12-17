import type { Frame } from "@foldy/frame"
import { rowExpressionScope, selectFloat64, type ScopedColumns } from "@foldy/frame/adapter"
import { Effect } from "effect"
import { calculation, fail, probability } from "../error.ts"
import { center, dot } from "./numbers.ts"
import {
  atLeast, type Category, checkExpression, checkSampleOptions, entries, type NumericColumns, readSample, type SampleOptions,
  type SampleSize, selecting, type Selector,
} from "./sample.ts"

export type Family = "gaussian" | "binomial" | "poisson"

export interface ModelOptions<A extends object, K extends string> extends SampleOptions {
  readonly predictors: NumericColumns<A, K>
  /** Include a constant term, default true. */
  readonly intercept?: boolean
  /** Confidence level for the coefficient table, default 0.95. */
  readonly confidence?: number
}

export interface Feature<K extends string> {
  readonly name: K
  readonly unit: number
  readonly origin: number
  readonly offset: number
  readonly scale: number
}

export interface Design<K extends string> extends SampleSize {
  readonly x: number[][]
  readonly y: number[]
  readonly keys: readonly Category[] | undefined
  readonly features: readonly Feature<K>[]
  readonly intercept: boolean
  readonly expressions: ScopedColumns<number | null | undefined, K>
  readonly exposureExpression: Frame.Expr<number | null | undefined> | undefined
  readonly exposure: readonly number[] | undefined
  readonly confidence: number
}

type TrainingOptions<A extends object, K extends string> = ModelOptions<A, K> & {
  readonly response: Selector<A, number | boolean>
  readonly exposure?: Selector<A, number>
}

// A declaration captures expressions exactly once. No frame or source is retained.
export function prepareDesign<A extends object, K extends string>(
  family: Family, options: TrainingOptions<A, K>, key?: Selector<A, Category>,
) {
  checkSampleOptions(options)
  const { intercept = true, confidence = 0.95 } = options
  if (typeof intercept !== "boolean") fail("InvalidArgument", "intercept must be boolean")
  probability(confidence, "confidence", true)
  const { scope, fields } = rowExpressionScope<A>()
  const predictors = selecting("predictors", () => entries(options.predictors(fields)))
  const response = selecting("response", () => options.response(fields))
  checkExpression(response, "response")
  for (const [key, expr] of predictors) checkExpression(expr, key)
  const spec: Record<string, "number" | "binary" | "count" | "category" | "positive"> =
    Object.fromEntries(predictors.map(([name]) => [name, "number"]))
  const fresh = (name: string) => {
    while (Object.hasOwn(spec, name)) name = "_" + name
    return name
  }
  const label = fresh("response")
  spec[label] = family === "binomial" ? "binary" : family === "poisson" ? "count" : "number"
  const selected: Array<readonly [string, Frame.Expr<unknown>]> = [...predictors, [label, response]]
  let keyLabel: string | undefined
  if (key !== undefined) {
    const id = selecting("key", () => key(fields))
    checkExpression(id, "key")
    keyLabel = fresh("key")
    spec[keyLabel] = "category"
    selected.push([keyLabel, id])
  }
  let exposureLabel: string | undefined, exposureExpression: Frame.Expr<number | null | undefined> | undefined
  const exposure = options.exposure
  if (exposure !== undefined) {
    if (family !== "poisson" || typeof exposure !== "function") fail("InvalidArgument", "Only Poisson regression accepts an exposure selector")
    exposureExpression = selecting("exposure", () => exposure(fields))
    checkExpression(exposureExpression, "exposure")
    exposureLabel = fresh("exposure")
    spec[exposureLabel] = "positive"
    selected.push([exposureLabel, exposureExpression])
  }
  return {
    projection: { scope, entries: selected }, spec, label, keyLabel, response, exposureLabel, exposureExpression,
    intercept, confidence, expressions: { scope, entries: predictors },
  }
}

export const training = Effect.fnUntraced(function*<A extends object, K extends string, E, R>(
  input: Frame<A, E, R>, family: Family, options: TrainingOptions<A, K>, key?: Selector<A, Category>,
) {
  const capture = yield* calculation(() => prepareDesign(family, options, key))
  return yield* readDesign(input, capture, options)
})

export type PreparedDesign<K extends string> = ReturnType<typeof prepareDesign<object, K>>

export const readDesign = Effect.fnUntraced(function*<K extends string, E, R>(
  input: Frame<object, E, R>, capture: PreparedDesign<K>, options: SampleOptions,
) {
  const projected = selectFloat64(input, capture.projection)
  const { n, dropped, data } = yield* readSample(projected, capture.spec, options)
  return yield* calculation((): Design<K> => {
    const { intercept, expressions, confidence } = capture
    atLeast(n, expressions.entries.length + Number(intercept) + 1, "Regression with residual degrees of freedom")
    const x: number[][] = intercept ? [Array<number>(n).fill(1)] : []
    const features = expressions.entries.map(([name]) => {
      const { unit, origin, offset, centered } = center(data[name]! as number[], intercept)
      const scale = Math.sqrt(dot(centered, centered) / n)
      if (scale === 0) fail("SingularDesign", `Predictor ${JSON.stringify(name)} has no variation in this design`)
      x.push(centered.map(x => x / scale))
      return Object.freeze({ name, unit, origin, offset, scale })
    })
    const keys = capture.keyLabel === undefined ? undefined : data[capture.keyLabel]!
    if (keys && new Set(keys).size !== n) fail("InvalidObservation", "The key must identify each complete observation uniquely")
    const exposure = capture.exposureLabel === undefined ? undefined : data[capture.exposureLabel]! as number[]
    return {
      n, dropped, features: Object.freeze(features), x, y: data[capture.label]!.map(Number), keys, intercept, expressions,
      exposure, exposureExpression: capture.exposureExpression, confidence,
    }
  })
})

export function logistic(eta: number) {
  const small = Math.exp(-Math.abs(eta))
  return eta >= 0 ? 1 / (1 + small) : small / (1 + small)
}

export function linkInverse(family: Family, eta: number) {
  return family === "binomial" ? logistic(eta) : family === "poisson" ? Math.exp(eta) : eta
}
