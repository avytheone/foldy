import type { Frame } from "@foldy/frame"
import type { ColumnSchemas, RequiredColumns as Row } from "@foldy/frame/adapter"
import { Effect } from "effect"
import { dual } from "effect/Function"
import { calculation, fail } from "./error.ts"
import { type Current, declaration, type Definition, fingerprint, type Identity, type ModelDefinition, owner } from "./internal/declaration.ts"
import { type ModelOptions, prepareDesign, readDesign } from "./internal/design.ts"
import { pcaCodec, type PcaSnapshot } from "./internal/pca-snapshot.ts"
import { glmCodec, type GlmSnapshot, olsCodec, type OlsSnapshot } from "./internal/regression-snapshot.ts"
import type { Column, WithFields } from "./internal/columns.ts"
import type { Analysis, Fresh, Scored } from "./internal/sample.ts"
import { fitPca, type PcaFit, type PcaInput, preparePca, project } from "./pca.ts"
import { predict } from "./prediction.ts"
import { covarianceOf, generalized, type GlmFamily, type GlmFit, glmSettings, linear, type OlsFit } from "./regression.ts"

/** Fit a declaration directly or in a frame pipeline. */
export const fit: {
  <A extends object, M>(definition: Definition<A, M>): <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>
  <A extends object, M, E, R>(frame: Frame<A, E, R>, definition: Definition<A, M>): Analysis<M, E, R>
} = dual(2, <A extends object, M, E, R>(frame: Frame<A, E, R>, definition: Definition<A, M>) => definition.fit(frame))

type Inputs<V extends number, C extends ColumnSchemas, T extends ColumnSchemas> = {
  /** Positive integer identifying the meaning of the inputs and formula. */
  readonly version: V
  /** Decoded columns available at both training and scoring time. */
  readonly requires: C
  /** Additional decoded columns required only for training. */
  readonly trainOnly: T & { readonly [P in keyof C]?: never }
}

type Input<B extends object, E, R, N extends string> = Frame<B, E, R> & Fresh<B, N>
type Output<B extends object, E, R, N extends string> = Frame<Scored<B, N>, E, R>
type Apply<X extends object, N extends string> = <B extends X, E, R>(frame: Input<B, E, R, N>) => Output<B, E, R, N>
type ApplyCurrent<M, X extends object, N extends string> = <B extends X, E, R>(frame: Input<B, E, R, N>) =>
  Effect.Effect<Output<B, E, R, N>, never, Current<M>>
type Named<I extends string, V extends number> = { readonly [owner]: Identity<I, V> }

type Regression<I extends string, V extends number, X extends object, T extends object, M, N extends string, S> =
  ModelDefinition<I, V, X & T, M, S> & {
    /** Read Current and add a prediction to the lazy query. Run Frame.collect to read the rows. */
    readonly predict: ApplyCurrent<M, X, N>
  }

function regression<I extends string, V extends number, X extends object, T extends object, M extends { readonly predict: Apply<X, N> }, N extends string, S>(
  base: ModelDefinition<I, V, X & T, M, S>,
): Regression<I, V, X, T, M, N, S> {
  return class extends base {
    static predict<B extends X, E, R>(frame: Input<B, E, R, N>) {
      return base.Current.useSync(model => model.predict<B, E, R>(frame))
    }
  }
}

function outputName<N extends string>(as: N | undefined): N {
  if (as === undefined) return "prediction" as N
  if (typeof as !== "string" || !as.length) fail("InvalidArgument", "A model needs a nonempty output name")
  return as
}

type Predictors<V extends number, C extends ColumnSchemas, T extends ColumnSchemas, K extends string, N extends string> =
  Inputs<V, C, T> & WithFields<ModelOptions<Row<C>, K>> & {
    /** Name of the added prediction column. Defaults to "prediction". */
    readonly as?: N
  }

export type NamedOls<I extends string, V extends number, X extends object, K extends string, N extends string> =
  OlsFit<X, K> & Named<I, V> & { readonly predict: Apply<X, N> }

// Name the class bases so consumers can export a subclass in a .d.ts without
// expanding the entire frame, schema and expression implementations.
export interface OlsModel<I extends string, V extends number, X extends object, T extends object, K extends string, N extends string>
  extends Regression<I, V, X, T, NamedOls<I, V, X, K, N>, N, OlsSnapshot<I, V>> {}

/** Declare an ordinary least-squares model. Only response can see trainOnly fields. */
export function Ols<
  const I extends string, const V extends number, const C extends ColumnSchemas, const T extends ColumnSchemas,
  const K extends string, const N extends string = "prediction",
>(
  id: I, options: Predictors<V, C, T, K, N> & {
    readonly response: Column<Row<C> & Row<T>, number>
    readonly covariance?: "classical" | "HC3"
  },
): OlsModel<I, V, Row<C>, Row<T>, K, N> {
  type X = Row<C>
  type A = X & Row<T>
  type M = NamedOls<I, V, X, K, N>
  const identity = [id, options.version] as const
  const settings = { ...options }
  const base = declaration<I, V, A, M, OlsSnapshot<I, V>>(identity, "ols", () => {
    const as = outputName(settings.as)
    const covariance = covarianceOf(settings.covariance)
    const plan = prepareDesign<A, K>("gaussian", settings)
    const bindings = fingerprint(plan.expressions, settings.requires, settings.trainOnly, { response: plan.response })
    const wrap = (fit: OlsFit<X, K>): M => Object.freeze({ ...fit, [owner]: identity, predict: predict(fit, { as }) })
    return {
      Fitted: olsCodec(identity, bindings, plan, covariance, wrap),
      fit: input => readDesign(input, plan, settings).pipe(
        Effect.flatMap(design => calculation(() => wrap(linear(design, covariance).fit))),
      ),
    }
  })
  return regression<I, V, X, Row<T>, M, N, OlsSnapshot<I, V>>(base)
}

export type NamedGlm<I extends string, V extends number, X extends object, K extends string, N extends string, F extends GlmFamily> =
  GlmFit<X, K, F> & Named<I, V> & { readonly predict: Apply<X, N> }

export interface GlmModel<I extends string, V extends number, X extends object, T extends object, K extends string, N extends string, F extends GlmFamily>
  extends Regression<I, V, X, T, NamedGlm<I, V, X, K, N, F>, N, GlmSnapshot<I, V, F>> {}

/** Declare a binomial or Poisson model. A Poisson exposure must also be available when scoring. */
export function Glm<
  const I extends string, const V extends number, const C extends ColumnSchemas, const T extends ColumnSchemas,
  const K extends string, const F extends GlmFamily, const N extends string = "prediction",
>(
  id: I, options: Predictors<V, C, T, K, N> & {
    readonly family: F
    readonly maxIterations?: number
    readonly tolerance?: number
  } & (
    | { readonly family: "binomial"; readonly response: Column<Row<C> & Row<T>, number | boolean>; readonly exposure?: never }
    | { readonly family: "poisson"; readonly response: Column<Row<C> & Row<T>, number>; readonly exposure?: Column<Row<C>, number> }
  ),
): GlmModel<I, V, Row<C>, Row<T>, K, N, F> {
  type X = Row<C>
  type A = X & Row<T>
  type M = NamedGlm<I, V, X, K, N, F>
  const identity = [id, options.version] as const
  const settings = { ...options }
  const base = declaration<I, V, A, M, GlmSnapshot<I, V, F>>(identity, settings.family, () => {
    const as = outputName(settings.as)
    const solver = glmSettings<F>(settings)
    const plan = prepareDesign<A, K>(solver.family, settings)
    const bindings = fingerprint(plan.expressions, settings.requires, settings.trainOnly, {
      response: plan.response, exposure: plan.exposureExpression,
    })
    const wrap = (fit: GlmFit<X, K, F>): M => Object.freeze({ ...fit, [owner]: identity, predict: predict(fit, { as }) })
    return {
      Fitted: glmCodec(identity, bindings, plan, solver.family, wrap),
      fit: input => readDesign(input, plan, settings).pipe(
        Effect.flatMap(design => generalized(design, solver)), Effect.map(wrap),
      ),
    }
  })
  return regression<I, V, X, Row<T>, M, N, GlmSnapshot<I, V, F>>(base)
}

export type NamedPca<I extends string, V extends number, X extends object, C extends string, K extends string> =
  PcaFit<X, C, K> & Named<I, V> & { readonly project: Apply<X, K> }

export interface PcaModel<I extends string, V extends number, X extends object, T extends object, P extends string, K extends string>
  extends ModelDefinition<I, V, X & T, NamedPca<I, V, X, P, K>, PcaSnapshot<I, V>> {
  /** Read Current and add the declared axes to the lazy query. */
  readonly project: ApplyCurrent<NamedPca<I, V, X, P, K>, X, K>
}

/** Declare standardized principal components. Projection does not require the training row order. */
export function Pca<
  const I extends string, const V extends number, const C extends ColumnSchemas, const T extends ColumnSchemas,
  const P extends string, const K extends string,
>(
  id: I, options: Inputs<V, C, T> & Omit<PcaInput<Row<C> & Row<T>, P, K>, "columns"> & {
    readonly columns: PcaInput<Row<C>, P, K>["columns"]
  },
): PcaModel<I, V, Row<C>, Row<T>, P, K> {
  type X = Row<C>
  type A = X & Row<T>
  type M = NamedPca<I, V, X, P, K>
  const identity = [id, options.version] as const
  const settings = { ...options }
  const base = declaration<I, V, A, M, PcaSnapshot<I, V>>(identity, "pca", () => {
    const plan = preparePca<Row<C> & Row<T>, P, K>(settings)
    const bindings = fingerprint(plan.expressions, settings.requires, settings.trainOnly, { rowOrder: plan.rowOrder })
    const wrap = (fit: PcaFit<X, P, K>): M => Object.freeze({
      ...fit, [owner]: identity, project: project(fit, { axes: plan.axes }),
    })
    return {
      Fitted: pcaCodec(identity, bindings, plan, wrap),
      fit: input => fitPca(input, plan, settings).pipe(Effect.map(wrap)),
    }
  })
  return class extends base {
    static project<B extends X, E, R>(frame: Input<B, E, R, K>) {
      return base.Current.useSync(model => model.project<B, E, R>(frame))
    }
  }
}
