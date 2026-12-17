import { Layer } from "effect"
import { Executor } from "./executor.ts"
import { checkLocal, executeLocal, materializeLocal, quantileLocal, streamLocal } from "./internal/local.ts"

/** Layer providing Frame.Executor for arrays, effects and streams. Supply source services separately. */
export const local = Layer.succeed(Executor, Executor.make({
  check: checkLocal,
  execute: executeLocal,
  stream: streamLocal,
  quantile: quantileLocal,
  materialize: materializeLocal,
}))
