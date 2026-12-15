import { Layer } from "effect"
import { Executor } from "./executor.ts"
import { checkLocal, executeLocal, materializeLocal, quantileLocal, streamLocal } from "./internal/local.ts"

/** Source resources come from the environment of each run. */
export const local = Layer.succeed(Executor, Executor.make({
  check: checkLocal,
  execute: executeLocal,
  stream: streamLocal,
  quantile: quantileLocal,
  materialize: materializeLocal,
}))
