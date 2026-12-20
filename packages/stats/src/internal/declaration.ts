import type { Frame } from "@foldy/frame"
import { type ColumnSchemas, expressionNode, type ScalarNode, type ScopedColumns } from "@foldy/frame/adapter"
import { Context, Effect, Schema, SchemaIssue, SchemaTransformation } from "effect"
import { calculation, fail, StatsError } from "../error.ts"
import type { Analysis } from "./sample.ts"

export type Identity<I extends string, V extends number> = readonly [id: I, version: V]
export const owner = Symbol("Stats.declaration")
declare const current: unique symbol
/** Effect environment identifier for the fitted value selected by an application. */
export interface Current<M> { readonly [current]: M }

export interface Definition<A extends object, M> {
  /** Train an independent model. This does not install it as Current. */
  readonly fit: <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>
}

interface Prepared<A extends object, M, S> extends Definition<A, M> {
  /** Encode the fitted parameters or restore them using the local declaration. */
  readonly Fitted: Schema.Codec<M, S>
}

export interface ModelDefinition<I extends string, V extends number, A extends object, M, S> extends Prepared<A, M, S> {
  new(): object
  readonly id: I
  readonly version: V
  /** Supply a fitted model through a Layer for static prediction or projection. */
  readonly Current: Context.Service<Current<M>, M>
}

export function declaration<I extends string, V extends number, A extends object, M, S>(
  identity: Identity<I, V>, kind: string, prepare: () => Prepared<A, M, S>,
): ModelDefinition<I, V, A, M, S> {
  const [id, version] = identity
  if (typeof id !== "string" || !id.trim() || !Number.isSafeInteger(version) || version < 1) {
    fail("InvalidArgument", "A model needs a nonempty id and a positive integer version")
  }
  // Cache the formula and codec only. Each run of fit reads its own input.
  let prepared: Prepared<A, M, S> | undefined
  const get = () => prepared ??= prepare()
  return class {
    static readonly id = id
    static readonly version = version
    static readonly Current = Context.Service<Current<M>, M>(`@foldy/stats/${kind}/${id}/v${version}/current`)
    static get Fitted() { return get().Fitted }
    static fit<E, R>(input: Frame<A, E, R>) {
      return Effect.flatMap(calculation(get), definition => definition.fit(input))
    }
  }
}

export function codec<I extends string, V extends number, M, W>(
  identity: Identity<I, V>, wire: Schema.Codec<W>, encode: (fit: M) => W, decode: (snapshot: W) => M,
): Schema.Codec<M, W> {
  const fitted = Schema.declare<M>((u): u is M =>
    typeof u === "object" && u !== null && owner in u && u[owner] === identity)
  return wire.pipe(Schema.decodeTo(fitted, SchemaTransformation.transformEffect<M, W>({
    encode: fit => Effect.succeed(encode(fit)),
    decode: (data, options) => Effect.try({
      try: () => decode(data),
      catch: error => {
        if (!(error instanceof StatsError)) throw error
        return new SchemaIssue.InvalidValue({ message: error.message }, data, options)
      },
    }),
  })))
}

// A synchronous, portable drift check, not an authenticity check. Only the
// fingerprint crosses the wire. Scope tokens, callbacks and literals stay local.
export function fingerprint(
  { scope, entries }: ScopedColumns, requires: ColumnSchemas, trainOnly: ColumnSchemas,
  extra: {
    readonly response?: Frame.Expr<unknown>
    readonly exposure?: Frame.Expr<unknown> | undefined
    readonly rowOrder?: readonly string[]
    /** Additional canonical settings used by a model adapter. Omit for existing v1 models. */
    readonly configuration?: object
  },
) {
  for (const fields of [requires, trainOnly]) {
    if (!fields || typeof fields !== "object" || Array.isArray(fields)) {
      fail("InvalidArgument", "requires and trainOnly must be maps of column schemas")
    }
  }
  const inputs = new Set(Object.keys(requires))
  const training = new Set(inputs)
  for (const name of Object.keys(trainOnly)) {
    if (inputs.has(name)) fail("InvalidArgument", `Duplicate model input ${JSON.stringify(name)}`)
    training.add(name)
  }
  if (extra.rowOrder?.some(key => !training.has(key))) fail("InvalidArgument", "Unknown rowOrder column")
  function visit(node: ScalarNode, allowed: Set<string>): unknown {
    if (!node) fail("InvalidArgument", "Expected a model row expression")
    switch (node._tag) {
      case "Field":
        if (node.scope !== scope || (!node.parent && !allowed.has(node.key))) {
          fail("InvalidArgument", `Undeclared model column ${JSON.stringify(node.key)}`)
        }
        return ["field", node.parent ? visit(node.parent, allowed) : null, node.key]
      case "Literal": return ["literal", node.value]
      case "IsIn": return ["in", visit(node.value, allowed), node.values]
      case "Unary": return [node.operator, visit(node.value, allowed)]
      case "Time": return [node.operator, visit(node.value, allowed), node.operator === "localDate" ? node.timeZone : node.onInvalid]
      case "Binary": return [node.operator, visit(node.left, allowed), visit(node.right, allowed)]
      case "IfElse": return ["if", visit(node.when, allowed), visit(node.then, allowed), visit(node.otherwise, allowed)]
      default: return fail("InvalidArgument", "Only row expressions are supported in models")
    }
  }
  const description = [
    [...inputs].sort(), [...training].sort(), entries.map(([name, expr]) => [name, visit(expr?.[expressionNode], inputs)]),
    extra.response && visit(extra.response[expressionNode], training),
    extra.exposure && visit(extra.exposure[expressionNode], inputs), extra.rowOrder,
    ...(extra.configuration === undefined ? [] : [extra.configuration]),
  ]
  const canonical = JSON.stringify(description, (_, value) => {
    if (typeof value === "bigint") return { bigint: String(value) }
    if (typeof value === "number" && (!Number.isFinite(value) || Object.is(value, -0))) {
      return { number: Object.is(value, -0) ? "-0" : String(value) }
    }
    return value
  })
  // FNV-1a 64 over UTF-8. No dependency on Node.js or an asynchronous crypto service.
  let hash = 0xcbf29ce484222325n
  for (const byte of new TextEncoder().encode(canonical)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n)
  }
  return hash.toString(16).padStart(16, "0")
}
