import { Frame } from "@foldy/frame"
import { Effect } from "effect"
import { dual } from "effect/Function"
import { calculation, fail, StatsError } from "../error.ts"
import { type Column, column, type FieldReader, type FieldRow, type Focus, isField, type Selector } from "./columns.ts"

export type Category = string | number | boolean | bigint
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
export type Analysis<B, E, R> = Effect.Effect<B, E | Frame.Failure | StatsError, R | Frame.Executor>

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
type Selectors<A extends object, S extends Kinds> = { readonly [K in keyof S]: Column<A, Values[S[K]]> }
type FieldRoles<S extends Kinds> = { readonly [K in keyof S]: Focus<Values[S[K]] | null> }
// A field alone supplies one numeric value and no mandatory method options.
type Shorthand<S, O, F> = [typeof single, {}] extends [S, O] ? F : never
type Sample<S extends Kinds> = SampleSize & { readonly data: { readonly [K in keyof S]: Array<Values[S[K]]> } }
type Options<A extends object, S extends Kinds, O> = Selectors<A, S> & SampleOptions & O
type Argument<A extends object, S extends Kinds, O> =
  | Options<A, S, O>
  | Shorthand<S, O, FieldReader<Selector<A, number>>>
type FieldOptions<S, O, F> = F & SampleOptions & O & Record<Exclude<keyof F, keyof S | keyof SampleOptions | keyof O>, never>

/** The same data-first and pipeable call signature for every statistic with fixed input roles. */
export interface Statistic<S extends Kinds, O, B> {
  <A extends object>(options: Argument<A, S, O>): <E, R>(input: Frame<A, E, R>) => Analysis<B, E, R>
  <const F extends FieldRoles<S>>(options: FieldOptions<S, O, F>):
    <E, R>(input: Frame<FieldRow<F[keyof S]>, E, R>) => Analysis<B, E, R>
  <const F extends Focus<number | null>>(field: Shorthand<S, O, F>):
    <E, R>(input: Frame<FieldRow<F>, E, R>) => Analysis<B, E, R>
  <A extends object, E, R>(input: Frame<A, E, R>, options: Argument<NoInfer<A>, S, O>): Analysis<B, E, R>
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
): Effect.fn.Return<Sample<S>, E | Frame.Failure | StatsError, R | Frame.Executor> {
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
  const keys = Object.keys(spec)
  const singleValue = keys.length === 1 && spec.value === "number"
  return dual(2, Effect.fn("Stats." + name)(function*<A extends object, E, R>(
    input: Frame<A, E, R>, argument: Options<A, S, O>,
  ): Effect.fn.Return<B, E | Frame.Failure | StatsError, R | Frame.Executor> {
    const { analyze, query, options } = yield* calculation(() => {
      const options = singleValue && isField(argument) && !("value" in argument) ? { ...argument, value: argument } : argument
      checkSampleOptions(options)
      const analyze = prepare(options)
      const query = Frame.select(input, fields =>
        Object.fromEntries(keys.map(key => [key, column(options[key]!, fields, key)] as const)))
      return { analyze, query, options }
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
