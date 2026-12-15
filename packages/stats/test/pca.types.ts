import type { Executor, Frame, FrameError } from "@foldy/frame"
import { Context, type Effect, pipe } from "effect"
import { expectTypeOf } from "vitest"
import { Stats, type StatsError, type BootstrapMeanResult, type PcaFit } from "@foldy/stats"

const { project } = Stats

class Source extends Context.Service<Source, number>()("test/pca/Source") { }

type Training = { readonly id: string; readonly x: number; readonly y: number; readonly note: string }
type Target = { readonly station: number; readonly x: number; readonly y: number; readonly label: string }

export function projectionContract(
  fit: PcaFit<Training, "distance" | "direction", "PC1" | "PC2">,
  compatible: Frame<Training & { readonly label: string }>,
  target: Frame<Target, "read-error", Source>,
  collision: Frame<Target & { readonly PC1: string }>,
) {
  const rebound = project(fit, target, { axes: ["PC1"], columns: $ => ({ distance: $.x, direction: $.y }) })
  expectTypeOf(rebound).toEqualTypeOf<Frame<Target & Readonly<Record<"PC1", number>>, "read-error", Source>>()
  const piped = compatible.pipe(project(fit, { axes: ["PC2"] }))
  expectTypeOf(piped).toEqualTypeOf<Frame<Training & { readonly label: string } & Readonly<Record<"PC2", number>>>>()

  const reboundPiped = target.pipe(project(fit, { axes: ["PC1"], columns: $ => ({ distance: $.x, direction: $.y }) }))
  expectTypeOf(reboundPiped).toEqualTypeOf<typeof rebound>()
  // @ts-expect-error Both forms require all training features.
  target.pipe(project(fit, { axes: ["PC1"], columns: $ => ({ distance: $.x }) }))
  // @ts-expect-error The axis name is already taken.
  collision.pipe(project(fit, { axes: ["PC1"], columns: $ => ({ distance: $.x, direction: $.y }) }))
  // @ts-expect-error Unbound expressions require compatibility with the training row.
  project(fit, target, { axes: ["PC1"] })
  // @ts-expect-error Data-last calls retain the same compatibility check.
  project(fit, { axes: ["PC1"] })(target)
  // @ts-expect-error An incomplete binding cannot widen the set of model names through inference.
  project(fit, target, { axes: ["PC1"], columns: $ => ({ distance: $.x }) })
  // @ts-expect-error Bindings see fields of the target row.
  project(fit, target, { axes: ["PC1"], columns: $ => ({ distance: $.id, direction: $.y }) })
  // @ts-expect-error Bindings require numeric expressions.
  project(fit, target, { axes: ["PC1"], columns: $ => ({ distance: $.label, direction: $.y }) })
  // @ts-expect-error An existing column cannot be replaced with a coordinate.
  project(fit, collision, { axes: ["PC1"], columns: $ => ({ distance: $.x, direction: $.y }) })
  // @ts-expect-error Unbound calls must preserve the row requirements of the model.
  const widen: PcaFit<object, "distance" | "direction", "PC1" | "PC2"> = fit
  void widen
}

export function computationContract(input: Frame.Materialized<Training>, rows: readonly Training[]) {
  const fit = input.pipe(Stats.pca({
    columns: $ => ({ x: $.x, y: $.y }),
    rowOrder: ["id"], axes: ["first"],
    scale: { method: "z-score", ddof: 1 },
    orient: { rule: "first-significant-loading", tolerance: 1e-8 },
    onConstant: "reject",
  }))
  expectTypeOf(fit).toEqualTypeOf<Effect.Effect<PcaFit<Training, "x" | "y", "first">, FrameError | StatsError, Executor>>()
  const interval = pipe(rows, Stats.bootstrapMean({ value: row => row.y, clusterBy: row => row.id }))
  expectTypeOf(interval).toEqualTypeOf<Effect.Effect<BootstrapMeanResult, StatsError>>()
}
