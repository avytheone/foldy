import { Frame } from "@foldy/frame"
import { extendFloat64, type RowExpressionScope, rowExpressionScope, selectFloat64, type ScopedColumns } from "@foldy/frame/adapter"
import { Effect } from "effect"
import { dual } from "effect/Function"
import { calculation, StatsError, type StatsErrorReason } from "./error.ts"
import { columns as bindColumns, type Columns, type FieldRow, type Focus, isField, type WithFields } from "./internal/columns.ts"
import type { Analysis, Fresh, Scored as Projected } from "./internal/sample.ts"

type NonEmpty<T> = readonly [T, ...ReadonlyArray<T>]
type PcaColumns<A extends object, C extends string> = Columns<A, C, number>
type Ordered = string | number | bigint | boolean
type OrderKey<A> = Extract<{
  [K in keyof A]-?: A[K] extends Ordered ? K : never
}[keyof A], string>

type Row = Readonly<Record<string, unknown>>

export interface PcaOptions<A extends object, C extends string, K extends string> {
  readonly columns: (fields: Frame.Fields<A>) => Readonly<Record<C, Frame.Expr<number>>>
  readonly rowOrder: NonEmpty<OrderKey<A>>
  readonly scale?: { readonly method: "z-score"; readonly ddof: number }
  readonly axes: NonEmpty<K>
  readonly orient?: { readonly rule: "first-significant-loading"; readonly tolerance: number }
  readonly onConstant?: "reject"
  readonly maxRows?: number
}

export type PcaInput<A extends object, C extends string, K extends string> = WithFields<PcaOptions<A, C, K>>

export interface PcaAxis<C extends string> {
  readonly eigenvalue: number
  readonly loadings: Readonly<Record<C, number>>
}

interface Feature<C extends string> {
  readonly name: C
  readonly unit: number
  readonly origin: number
  readonly offset: number
  readonly deviation: number
}

export const model = Symbol("Stats.PcaFit")
declare const modelInput: unique symbol

export interface PcaFit<in out A extends object, C extends string, K extends string> {
  readonly axes: Readonly<Record<K, PcaAxis<C>>>
  readonly spectrum: ReadonlyArray<number>
  readonly [modelInput]?: (row: A) => A
  readonly [model]: {
    readonly expressions: ScopedColumns<number, C>
    readonly features: ReadonlyArray<Feature<C>>
  }
}

const issue = (message: string, reason: StatsErrorReason = "InvalidArgument") => new StatsError({ message, reason })
const hasUniqueNames = (names: ReadonlyArray<string>) =>
  names.length > 0 && names.every(name => typeof name === "string" && name.length > 0) && new Set(names).size === names.length

function captureColumns<A extends object, C extends string>(
  selector: PcaColumns<A, C>, { scope, fields }: RowExpressionScope<A>,
): ScopedColumns<number, C> {
  return { scope, entries: bindColumns(selector, fields, "Stats.pca columns") }
}

export const pca: {
  <A extends object, const C extends string, const K extends string>(
    options: PcaInput<A, C, K>,
  ): <E, R>(input: Frame<A, E, R>) => Analysis<PcaFit<A, C, K>, E, R>
  <const C extends Readonly<Record<string, Focus<number>>>, const O extends string | Focus<Ordered>, const K extends string>(
    options: Omit<PcaOptions<object, string, K>, "columns" | "rowOrder"> & { readonly columns: C; readonly rowOrder: NonEmpty<O> },
  ): <A extends FieldRow<C[keyof C] | O> & Record<Extract<O, string>, Ordered>, E, R>(input: Frame<A, E, R>) =>
    Analysis<PcaFit<A, keyof C & string, K>, E, R>
  <A extends object, E, R, const C extends string, const K extends string>(
    input: Frame<A, E, R>, options: PcaInput<NoInfer<A>, C, K>,
  ): Analysis<PcaFit<A, C, K>, E, R>
} = dual(2, Effect.fn("Stats.pca")(function*<A extends object, E, R, C extends string, K extends string>(
  input: Frame<A, E, R>, options: PcaInput<A, C, K>,
): Effect.fn.Return<PcaFit<A, C, K>, E | Frame.Failure | StatsError, R | Frame.Executor> {
  const prepared = yield* calculation(() => preparePca(options))
  return yield* fitPca(input, prepared, options)
}))

export function preparePca<A extends object, C extends string, K extends string>(options: PcaInput<A, C, K>) {
  if (!Array.isArray(options?.axes) || !Array.isArray(options.rowOrder) || !options.columns) {
    throw issue("Stats.pca requires axes, rowOrder and columns")
  }
  const { columns, scale = { method: "z-score", ddof: 1 },
    orient = { rule: "first-significant-loading", tolerance: 1e-8 }, onConstant = "reject" } = options
  if (!scale || !orient) throw issue("Stats.pca requires scale and orient option objects")
  const { method, ddof } = scale, { rule, tolerance } = orient
  const axes: NonEmpty<K> = [options.axes[0], ...options.axes.slice(1)]
  const rowOrder = options.rowOrder.map(key => isField(key) ? key.name : key)
  if (!hasUniqueNames(axes)) throw issue("Stats.pca requires unique, non-empty axis names")
  if (!hasUniqueNames(rowOrder)) throw issue("Stats.pca requires unique, non-empty rowOrder column names")
  if (method !== "z-score" || !Number.isSafeInteger(ddof) || ddof < 0) {
    throw issue("Stats.pca requires z-score scaling with a non-negative integer ddof")
  }
  if (rule !== "first-significant-loading" || !(tolerance >= 0 && tolerance < 1)) {
    throw issue("Stats.pca requires first-significant-loading orientation with tolerance in [0, 1)")
  }
  if (onConstant !== "reject") throw issue("Stats.pca supports only onConstant: reject")

  const scope = rowExpressionScope<A>()
  const expressions = captureColumns(columns, scope)
  const names = expressions.entries.map(([name]) => name)
  if (!hasUniqueNames(names)) throw issue("Stats.pca requires non-empty feature names")
  if (axes.length > names.length) throw issue("Stats.pca cannot fit more axes than features")

  // Use binary64 after exposing input cells, just as scoring does. Positional names separate
  // feature aliases from order keys; the row order is not part of the scoring model.
  const keys = scope.fields as Readonly<Record<string, Frame.Expr<unknown>>>
  const projection = {
    scope: scope.scope,
    entries: [
      ...expressions.entries.map(([, expression], i) => [String(i), expression] as const),
      ...rowOrder.map((key, i) => [String(names.length + i), keys[key]!] as const),
    ],
  }
  return { projection, expressions, names, axes, rowOrder, ddof, tolerance }
}

export type PreparedPca<C extends string, K extends string> = ReturnType<typeof preparePca<Record<string, string>, C, K>>

export const fitPca = Effect.fnUntraced(function*<C extends string, K extends string, E, R>(
  input: Frame<object, E, R>, prepared: PreparedPca<C, K>,
  options: { readonly maxRows?: number },
) {
  const rows = yield* Frame.collect(selectFloat64(input, prepared.projection), options)
  return yield* calculation(() => fitRows(rows, prepared))
})

function orderedRows(rows: ReadonlyArray<Row>, width: number, keys: ReadonlyArray<string>): ReadonlyArray<Row> {
  const keyTypes: Array<string | undefined> = []
  for (const row of rows) {
    for (let i = 0; i < keys.length; i++) {
      const value = row[width + i]
      const type = typeof value
      if (!(type === "string" || type === "bigint" || type === "boolean" || (type === "number" && Number.isFinite(value))) ||
        (keyTypes[i] !== undefined && keyTypes[i] !== type)) {
        throw issue(`Stats.pca rowOrder column ${JSON.stringify(keys[i])} must have comparable, non-missing values of one type`, "InvalidObservation")
      }
      keyTypes[i] = type
    }
  }
  const compare = (left: Row, right: Row) => {
    for (let i = width, end = width + keys.length; i < end; i++) {
      // Both values use the same validated primitive type.
      const a = left[i] as Ordered, b = right[i] as Ordered
      if (a < b) return -1
      if (a > b) return 1
    }
    return 0
  }
  const duplicateKey = "Stats.pca rowOrder must uniquely identify each training row"
  for (let i = 1; i < rows.length; i++) {
    const order = compare(rows[i - 1]!, rows[i]!)
    if (order === 0) throw issue(duplicateKey, "InvalidObservation")
    if (order > 0) {
      const sorted = rows.toSorted(compare)
      for (let j = 1; j < sorted.length; j++) if (compare(sorted[j - 1]!, sorted[j]!) === 0) throw issue(duplicateKey, "InvalidObservation")
      return sorted
    }
  }
  return rows
}

function fitRows<C extends string, K extends string>(rows: ReadonlyArray<Row>, options: {
  readonly expressions: ScopedColumns<number, C>
  readonly names: ReadonlyArray<C>
  readonly axes: ReadonlyArray<K>
  readonly rowOrder: ReadonlyArray<string>
  readonly ddof: number
  readonly tolerance: number
}) {
  const { expressions, names, axes, ddof, rowOrder, tolerance } = options
  const count = rows.length
  const size = names.length
  if (count < 2 || count <= ddof) throw issue("Stats.pca requires at least two rows and more rows than ddof", "InsufficientData")
  const ordered = orderedRows(rows, size, rowOrder)
  const units = new Float64Array(size)
  for (const row of ordered) {
    for (let i = 0; i < size; i++) {
      const value = row[i]
      if (typeof value !== "number" || !Number.isFinite(value)) {
        throw issue(`Stats.pca feature ${JSON.stringify(names[i])} must have finite numeric values`, "InvalidObservation")
      }
      units[i] = Math.max(units[i]!, Math.abs(value))
    }
  }

  // Binary units avoid overflow/underflow in moments without rounding away the spread of a large-offset column.
  // Shift by the first observation before estimating the mean so close values do not cancel when centered.
  const origins = new Float64Array(size)
  for (let i = 0; i < size; i++) {
    units[i] = units[i] === 0 ? 1 : 2 ** Math.min(1023, Math.floor(Math.log2(units[i]!)))
    origins[i] = (ordered[0]![i] as number) / units[i]!
  }
  const offsets = new Float64Array(size)
  const compensation = new Float64Array(size * size)
  for (const row of ordered) {
    for (let i = 0; i < size; i++) addCompensated(offsets, compensation, i, (row[i] as number) / units[i]! - origins[i]!)
  }
  for (let i = 0; i < size; i++) offsets[i] = offsets[i]! / count

  const matrix = new Float64Array(size * size)
  const centered = new Float64Array(size)
  compensation.fill(0)
  for (const row of ordered) {
    for (let i = 0; i < size; i++) centered[i] = (row[i] as number) / units[i]! - origins[i]! - offsets[i]!
    for (let i = 0; i < size; i++) {
      const value = centered[i]!
      for (let j = i; j < size; j++) addCompensated(matrix, compensation, i * size + j, value * centered[j]!)
    }
  }
  const norms = new Float64Array(size)
  const features = names.map((name, i) => {
    const squares = matrix[i * size + i]!
    if (squares === 0) throw issue(`Stats.pca cannot scale constant feature ${JSON.stringify(name)}`, "ConstantSample")
    norms[i] = Math.sqrt(squares)
    return Object.freeze({ name, unit: units[i]!, origin: origins[i]!, offset: offsets[i]!, deviation: Math.sqrt(squares / (count - ddof)) })
  })
  for (let i = 0; i < size; i++) {
    matrix[i * size + i] = 1
    for (let j = i + 1; j < size; j++) {
      const correlation = matrix[i * size + j]! / norms[i]! / norms[j]!
      matrix[i * size + j] = matrix[j * size + i] = Math.max(-1, Math.min(1, correlation))
    }
  }

  const vectors = diagonalize(matrix, size)
  const eigenvalue = (index: number) => matrix[index * size + index]!
  const sorted = Array.from({ length: size }, (_, i) => i).sort((a, b) => eigenvalue(b) - eigenvalue(a))
  const rounding = 8 * Number.EPSILON * size
  const spectrum = Object.freeze(sorted.map(index => {
    const value = eigenvalue(index)
    if (value < -rounding) throw issue("Stats.pca correlation matrix has a negative eigenvalue outside numerical tolerance", "NumericRange")
    return Math.max(0, value)
  }))
  const fittedAxes = Object.create(null) as Record<K, PcaAxis<C>>
  for (let i = 0; i < axes.length; i++) {
    const axis = axes[i]!, index = sorted[i]!
    const first = names.findIndex((_, j) => Math.abs(vectors[j * size + index]!) > tolerance)
    if (first < 0) throw issue(`Stats.pca axis ${JSON.stringify(axis)} has no loading above the orientation tolerance`)
    const sign = vectors[first * size + index]! < 0 ? -1 : 1
    const loadings = Object.create(null) as Record<C, number>
    for (let j = 0; j < size; j++) loadings[names[j]!] = (sign * vectors[j * size + index]!) || 0
    fittedAxes[axis] = Object.freeze({ eigenvalue: spectrum[i]!, loadings: Object.freeze(loadings) })
  }
  return Object.freeze({ axes: Object.freeze(fittedAxes), spectrum, [model]: Object.freeze({ expressions, features: Object.freeze(features) }) })
}

function addCompensated(sum: Float64Array, correction: Float64Array, i: number, value: number): void {
  const old = sum[i]!
  const delta = value - correction[i]!
  const next = old + delta
  correction[i] = (next - old) - delta
  sum[i] = next
}

/** Cyclic symmetric Jacobi: orthogonal rotations diagonalize the matrix in place and accumulate its eigenvectors. */
function diagonalize(matrix: Float64Array, size: number): Float64Array {
  const vectors = new Float64Array(size * size)
  for (let i = 0; i < size; i++) vectors[i * size + i] = 1
  // The initial correlation matrix has unit diagonal. Ignoring roundoff-sized off-diagonal entries
  // bounds the residual and avoids chasing noise in a repeated eigenspace.
  for (let sweep = 0; sweep < 50; sweep++) {
    let rotated = false
    for (let p = 0; p < size - 1; p++) {
      const pp = p * size + p
      for (let q = p + 1; q < size; q++) {
        const qq = q * size + q
        const pq = p * size + q
        const off = matrix[pq]!
        if (Math.abs(off) <= Number.EPSILON) continue
        rotated = true
        const tau = (matrix[qq]! - matrix[pp]!) / (2 * off)
        const tangent = (tau < 0 ? -1 : 1) / (Math.abs(tau) + Math.hypot(1, tau))
        const cosine = 1 / Math.hypot(1, tangent)
        const sine = tangent * cosine
        matrix[pp] = matrix[pp]! - tangent * off
        matrix[qq] = matrix[qq]! + tangent * off
        matrix[pq] = matrix[q * size + p] = 0
        for (let r = 0; r < size; r++) {
          const rp = r * size + p, rq = r * size + q
          if (r !== p && r !== q) {
            const a = matrix[rp]!, b = matrix[rq]!
            matrix[rp] = matrix[p * size + r] = cosine * a - sine * b
            matrix[rq] = matrix[q * size + r] = sine * a + cosine * b
          }
          const a = vectors[rp]!, b = vectors[rq]!
          vectors[rp] = cosine * a - sine * b
          vectors[rq] = sine * a + cosine * b
        }
      }
    }
    if (!rotated) return vectors
  }
  throw issue("Stats.pca eigendecomposition did not converge", "NoConvergence")
}

type NoCollision<B, Axes extends NonEmpty<string>> = Fresh<B, Axes[number]>
type ProjectOptions<B extends object, C extends string, Axes extends NonEmpty<string>> = {
  readonly axes: Axes
  readonly columns?: PcaColumns<B, C>
}

export function project<A extends object, C extends string, K extends string, B extends A, E, R, const Axes extends NonEmpty<NoInfer<K>>>(
  fit: PcaFit<A, C, K>,
  input: Frame<B, E, R>,
  options: { readonly axes: Axes; readonly columns?: never } & NoCollision<B, Axes>,
): Frame<Projected<B, Axes[number]>, E, R>
export function project<A extends object, C extends string, K extends string, B extends object, E, R, const Axes extends NonEmpty<NoInfer<K>>>(
  fit: PcaFit<A, C, K>,
  input: Frame<B, E, R>,
  options: { readonly axes: Axes; readonly columns: PcaColumns<NoInfer<B>, NoInfer<C>> } & NoCollision<B, Axes>,
): Frame<Projected<B, Axes[number]>, E, R>
export function project<A extends object, C extends string, K extends string, const Axes extends NonEmpty<NoInfer<K>>>(
  fit: PcaFit<A, C, K>,
  options: { readonly axes: Axes; readonly columns?: never },
): <B extends A, E, R>(input: Frame<B, E, R> & NoCollision<B, Axes>) => Frame<Projected<B, Axes[number]>, E, R>
export function project<A extends object, C extends string, K extends string, B extends object, const Axes extends NonEmpty<NoInfer<K>>>(
  fit: PcaFit<A, C, K>,
  options: { readonly axes: Axes; readonly columns: PcaColumns<B, NoInfer<C>> },
): <E, R>(input: Frame<B, E, R> & NoCollision<B, Axes>) => Frame<Projected<B, Axes[number]>, E, R>
export function project<
  A extends object, C extends string, K extends string, const Axes extends NonEmpty<NoInfer<K>>,
  const P extends Readonly<Record<NoInfer<C>, Focus<number>>>,
>(
  fit: PcaFit<A, C, K>,
  options: { readonly axes: Axes; readonly columns: P & Record<Exclude<keyof P, C>, never> },
): <B extends FieldRow<P[keyof P]>, E, R>(input: Frame<B, E, R> & NoCollision<B, Axes>) => Frame<Projected<B, Axes[number]>, E, R>
export function project<A extends object, C extends string, K extends string, B extends object, E, R, const Axes extends NonEmpty<K>>(
  fit: PcaFit<A, C, K>,
  inputOrOptions: Frame<B, E, R> | ProjectOptions<B, C, Axes>,
  options?: ProjectOptions<B, C, Axes>,
) {
  const selected = options ?? (inputOrOptions as ProjectOptions<B, C, Axes>)
  const axes = Array.isArray(selected.axes) ? [...selected.axes] as Array<Axes[number]> : []
  const { columns } = selected
  const apply = (input: Frame<B, E, R>) => projectFrame(fit, input, axes, columns)
  return options === undefined ? apply : apply(inputOrOptions as Frame<B, E, R>)
}

function projectFrame<A extends object, C extends string, K extends string, B extends object, E, R, N extends K>(
  fit: PcaFit<A, C, K>, input: Frame<B, E, R>, axes: ReadonlyArray<N>, columns: PcaColumns<B, C> | undefined,
): Frame<Projected<B, N>, E, R> {
  const invalid = (message: string) => extendFloat64<B, E, R, N>(input, { _tag: "Invalid", message: `Stats.project ${message}` })
  if (!hasUniqueNames(axes) || axes.some(axis => !Object.hasOwn(fit.axes, axis))) {
    return invalid("requires unique axes from the fitted PCA")
  }
  const { features } = fit[model]
  let { expressions } = fit[model]
  if (columns !== undefined) {
    try {
      expressions = captureColumns(columns, rowExpressionScope<B>())
    } catch {
      return invalid("requires a valid columns selector")
    }
    const names = new Set(expressions.entries.map(([name]) => name))
    if (names.size !== features.length || features.some(({ name }) => !names.has(name))) {
      return invalid("requires columns for exactly the fitted feature names")
    }
  }

  const { scope, fields } = rowExpressionScope<Readonly<Record<string, number>>>()
  const normalized = new Map<C, Frame.Expr<number>>()
  const scores: Array<readonly [N, Frame.Expr<number>]> = []
  for (const axis of axes) {
    const { loadings } = fit.axes[axis]
    const terms: Array<Frame.Expr<number>> = []
    for (const { name, unit, origin, offset, deviation } of features) {
      const loading: number = loadings[name]
      if (loading === 0) continue
      let z = normalized.get(name)
      if (z === undefined) {
        z = fields[name]!.div(unit).sub(origin).sub(offset).div(deviation)
        normalized.set(name, z)
      }
      terms.push(z.mul(loading))
    }
    // A balanced expression avoids a deep left-recursive tree on wide inputs.
    for (let n = terms.length; n > 1;) {
      let next = 0
      for (let i = 0; i < n; i += 2) terms[next++] = i + 1 < n ? terms[i]!.add(terms[i + 1]!) : terms[i]!
      n = next
    }
    scores.push([axis, terms[0]!])
  }
  const bindings = normalized.size === expressions.entries.length ? expressions
    : { scope: expressions.scope, entries: expressions.entries.filter(([name]) => normalized.has(name)) }
  return extendFloat64(input, { _tag: "Extend", bindings, columns: { scope, entries: scores } })
}
