import type { Frame } from "@foldy/frame"
import type { ColumnSchemas, RequiredColumns } from "@foldy/frame/adapter"
import type { Current, ModelDefinition, StatsError } from "@foldy/stats"
import { calculation, declaration, type Identity, owner } from "@foldy/stats/adapter"
import { Effect } from "effect"
import { evaluate, type Testable } from "./backtest.ts"
import { prepare } from "./internal/series.ts"
import { forecastCodec, type ForecastSnapshot } from "./internal/snapshot.ts"
import type { Parameters, Trained } from "./internal/state.ts"
import { train } from "./internal/train.ts"
import { type Method, type Methods, type PredictOptions, type SeriesInput, type Specification, specification } from "./options.ts"
import { type ForecastTotal, predict, type Prediction, total } from "./predict.ts"

export interface FittedForecast<I extends string, V extends number, K extends Method> extends Trained {
  readonly [owner]: Identity<I, V>
  readonly parameters: Extract<Parameters, { readonly method: K }>
  /** Produce a local frame. Reading the training source again is unnecessary. */
  readonly predict: (options: PredictOptions) => Effect.Effect<Frame<Prediction>, StatsError>
  /** Sum the horizon, propagating covariance across steps. */
  readonly total: (options: PredictOptions) => Effect.Effect<ForecastTotal, StatsError>
}

export interface ForecastModel<I extends string, V extends number, A extends object, K extends Method>
  extends ModelDefinition<I, V, A, FittedForecast<I, V, K>, ForecastSnapshot<I, V>>, Testable<A> {
  readonly predict: (options: PredictOptions) => Effect.Effect<Frame<Prediction>, StatsError, Current<FittedForecast<I, V, K>>>
  readonly total: (options: PredictOptions) => Effect.Effect<ForecastTotal, StatsError, Current<FittedForecast<I, V, K>>>
}

export interface ForecastConstructor<K extends Method> {
  <const I extends string, const V extends number, const C extends ColumnSchemas>(
    id: I, options: SeriesInput<C> & Methods[K] & { readonly version: V },
  ): ForecastModel<I, V, RequiredColumns<C>, K>
}

export function model<K extends Method>(method: K): ForecastConstructor<K> {
  return function<const I extends string, const V extends number, const C extends ColumnSchemas>(
    id: I, options: SeriesInput<C> & Methods[K] & { readonly version: V },
  ): ForecastModel<I, V, RequiredColumns<C>, K> {
    type A = RequiredColumns<C>
    type M = FittedForecast<I, V, K>
    const identity = [id, options.version] as const
    const settings = { ...options, method } as Specification & SeriesInput<C>
    const input = settings.method === "arima" && Array.isArray(settings.order)
      ? { ...settings, order: [...settings.order] as typeof settings.order } : settings
    const build = () => {
      const spec = specification(input)
      return { ...prepare(input, spec), spec }
    }
    let prepared: ReturnType<typeof build> | undefined
    const get = () => prepared ??= build()
    const base = declaration<I, V, A, M, ForecastSnapshot<I, V>>(identity, "forecast/" + method, () => {
      const { spec, read, step, bindings } = get()
      const wrap = (state: Trained): M => Object.freeze({
        ...state, parameters: state.parameters as M["parameters"], [owner]: identity,
        predict: (options: PredictOptions) => predict(state, options),
        total: (options: PredictOptions) => total(state, options),
      })
      return {
        Fitted: forecastCodec(identity, bindings, step, spec, wrap),
        fit: frame => read(frame).pipe(
          Effect.flatMap(({ time, value }) => train(value, time[time.length - 1]!, step, spec)),
          Effect.map(wrap),
        ),
      }
    })
    return class extends base {
      static predict(options: PredictOptions) {
        return base.Current.use(fit => fit.predict(options))
      }
      static total(options: PredictOptions) {
        return base.Current.use(fit => fit.total(options))
      }
      static readonly backtest: Testable<A>["backtest"] = (frame, options) =>
        calculation(get).pipe(Effect.flatMap(({ spec, read, step }) => evaluate(read(frame), spec, step, options)))
    }
  }
}
