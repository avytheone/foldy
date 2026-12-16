import { Columns, type Executor, type Expr, type Fields, Frame, type FrameError } from "@foldy/frame"
import { expressionNode } from "@foldy/frame/adapter"
import { Effect } from "effect"
import { dual } from "effect/Function"
import { calculation, fail, StatsError } from "../error.ts"

export type Category = string | number | boolean | bigint
export type Selector<A extends object, V> = (fields: Fields<A>) => Expr<V | null | undefined>
export type NumericColumns<A extends object, K extends string> =
  (fields: Fields<A>) => Readonly<Record<K, Expr<number | null | undefined>>>
export interface SampleOptions {
  /** Drop incomplete rows together (default), or fail at the first missing cell. */
  readonly missing?: "drop" | "fail"
  /** Limit the number of input rows, before missing values are removed. Never truncates. */
  readonly maxRows?: number
}
export interface SampleSize {
  /** Number of complete rows actually used. */
  readonly n: number
  /** Number of rows excluded because a selected cell was missing. */
  readonly dropped: number
}
export type Analysis<B, E, R> = Effect.Effect<B, E | FrameError | StatsError, R | Executor>

// Distribute over the row union before NoInfer. Wrapping the row would only
// check the keys shared by all variants, allowing a partial overwrite.
type RowKeys<A> = A extends unknown ? keyof A : never
export type Fresh<A, N extends string> = Extract<N, NoInfer<RowKeys<A>>> extends never ? unknown : never
/** Original row with the numeric fields added by prediction or projection. */
export type Scored<A, N extends string> = A & Readonly<Record<N, number>>

interface Values {
  number: number; boolean: boolean; category: Category; binary: number | boolean
  count: number; positive: number; nonnegative: number; fraction: number
}
type Kinds = Readonly<Record<string, keyof Values>>
type Selectors<A extends object, S extends Kinds> = { readonly [K in keyof S]: Selector<A, Values[S[K]]> }
type Sample<S extends Kinds> = SampleSize & { readonly data: { readonly [K in keyof S]: Array<Values[S[K]]> } }
type Options<A extends object, S extends Kinds, O> = Selectors<A, S> & SampleOptions & O

/** The same data-first and pipeable call signature for every statistic with fixed input roles. */
export interface Statistic<S extends Kinds, O, B> {
  <A extends object>(options: Options<A, S, O>): <E, R>(input: Frame<A, E, R>) => Analysis<B, E, R>
  <A extends object, E, R>(input: Frame<A, E, R>, options: Options<NoInfer<A>, S, O>): Analysis<B, E, R>
}

export function checkSampleOptions(options: SampleOptions): void {
  if (!options || typeof options !== "object" || Array.isArray(options)) fail("InvalidArgument", "An options object is required")
  if (options.missing !== undefined && options.missing !== "drop" && options.missing !== "fail") {
    fail("InvalidArgument", 'missing must be "drop" or "fail"')
  }
}

export function atLeast(n: number, min: number, name: string) {
  if (n < min) fail("InsufficientData", `${name} requires at least ${min} complete ${min === 1 ? "row" : "rows"}; received ${n}`)
}

export function selecting<B>(name: string, run: () => B): B {
  try {
    return run()
  } catch (cause) {
    if (cause instanceof StatsError) throw cause
    throw new StatsError({ reason: "SelectorFailed", message: `${name} selector failed`, cause })
  }
}

export function checkExpression(expression: Expr<unknown>, name: string) {
  if (!expression?.[expressionNode]) fail("InvalidArgument", `${name} must return a row expression`)
}

export function entries<K extends string, V>(columns: Readonly<Record<K, V>>): Array<[K, V]> {
  if (!columns || typeof columns !== "object" || Array.isArray(columns)) fail("InvalidArgument", "Expected named columns")
  const pairs = Object.entries(columns) as Array<[K, V]>
  if (pairs.length === 0 || pairs.some(([name]) => name.length === 0)) fail("InvalidArgument", "Expected at least one nonempty column name")
  return pairs
}

function valid(value: unknown, kind: keyof Values) {
  if (kind === "binary") return value === 0 || value === 1 || typeof value === "boolean"
  if (kind === "count") return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
  if (kind === "fraction") return typeof value === "number" && value > 0 && value < 1
  if (kind === "positive" || kind === "nonnegative") {
    return typeof value === "number" && Number.isFinite(value) && (kind === "positive" ? value > 0 : value >= 0)
  }
  if (kind === "number") return typeof value === "number" && Number.isFinite(value)
  if (kind === "boolean") return typeof value === "boolean"
  return typeof value === "string" || typeof value === "bigint" || typeof value === "boolean" || Number.isFinite(value)
}

/** The projection and row limit go to the selected executor. Transpose only
 * complete cases; column-wise filtering would misalign pairs and predictors. */
export const readSample = Effect.fnUntraced(function*<E, R, S extends Kinds>(
  projected: Frame<Readonly<Record<string, unknown>>, E, R>, spec: S, options: SampleOptions,
): Effect.fn.Return<Sample<S>, E | FrameError | StatsError, R | Executor> {
  const rows = yield* Frame.collect(projected, options)
  const keys = Object.keys(spec)
  const columns = Object.fromEntries(keys.map(key => [key, [] as Category[]]))
  let dropped = 0
  for (let i = 0; i < rows.length; i++) {
    if (i !== 0 && i % 4096 === 0) yield* Effect.yieldNow
    const row = rows[i]!
    const missing = keys.find(k => row[k] == null)
    if (missing !== undefined && options.missing !== "fail") {
      dropped++
      continue
    }
    for (const key of keys) {
      const value = row[key], kind = spec[key]!
      if (!valid(value, kind)) {
        const expected = {
          number: "a finite number", boolean: "a boolean", category: "a scalar category",
          binary: "a boolean or 0/1", count: "a nonnegative safe integer",
          positive: "a positive finite number", nonnegative: "a nonnegative finite number", fraction: "a number strictly between zero and one",
        }[kind]
        return yield* new StatsError({
          reason: "InvalidObservation", row: i + 1, column: key,
          message: `Expected ${expected} for ${JSON.stringify(key)} at row ${i + 1}${value == null ? ", got a missing value" : ""}`,
        })
      }
      columns[key]!.push(value as Category)
    }
  }
  return { n: rows.length - dropped, dropped, data: columns as Sample<S>["data"] }
})

/** Validate the configuration and run the selectors before acquiring the source.
 * The prepared calculation sees no frame internals, services or nullable cells. */
export function statistic<const S extends Kinds, O, B>(
  name: string, spec: S, prepare: (options: O) => (sample: Sample<S>) => B,
): Statistic<S, O, B> {
  return effectStatistic(name, spec, (options: O) => {
    const analyze = prepare(options)
    return sample => calculation(() => analyze(sample))
  })
}

export function effectStatistic<const S extends Kinds, O, B>(
  name: string, spec: S, prepare: (options: O) => (sample: Sample<S>) => Effect.Effect<B, StatsError>,
): Statistic<S, O, B> {
  return dual(2, Effect.fn("Stats." + name)(function*<A extends object, E, R>(
    input: Frame<A, E, R>, options: Options<A, S, O>,
  ): Effect.fn.Return<B, E | FrameError | StatsError, R | Executor> {
    const { analyze, query } = yield* calculation(() => {
      checkSampleOptions(options)
      const analyze = prepare(options)
      const query = Columns.select(input, fields => Object.fromEntries(Object.keys(spec).map(key => {
        const selector = options[key]
        if (typeof selector !== "function") fail("InvalidArgument", `${name} requires a ${key} selector`)
        const expression = selecting(key, () => selector(fields))
        checkExpression(expression, key)
        return [key, expression] as const
      })))
      return { analyze, query }
    })
    const sample = yield* readSample(query, spec, options)
    return yield* analyze(sample)
  }))
}

export const single = { value: "number" } as const
export const pair = { x: "number", y: "number" } as const
export const independent = { value: "number", group: "boolean" } as const

export function split(values: readonly number[], groups: readonly boolean[]) {
  const x: number[] = [], y: number[] = []
  for (let i = 0; i < values.length; i++) (groups[i] ? x : y).push(values[i]!)
  return [x, y] as const
}

export function groupsOf(values: readonly number[], labels: readonly Category[]) {
  const groups = new Map<Category, number[]>()
  for (let i = 0; i < values.length; i++) {
    const key = labels[i]!, group = groups.get(key)
    if (group === undefined) groups.set(key, [values[i]!])
    else group.push(values[i]!)
  }
  if (groups.size < 2) fail("InsufficientData", "Expected observations from at least two groups")
  return groups
}
