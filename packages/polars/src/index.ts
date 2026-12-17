import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import { FileWriter } from "@foldy/io/files"
import { NodeFiles } from "@foldy/io/node"

// Load the native library only when the execution layer is built.
const driver = Effect.tryPromise({
  try: () => import("./executor.ts"),
  catch: cause => new Frame.ExecutionFailed({ cause }),
})

const layerWithoutDependencies = Layer.effect(Frame.Executor, Effect.gen(function*() {
  const writer = yield* FileWriter
  const { make } = yield* driver
  return make(writer)
}))

export const Polars = {
  /** Build a Polars executor with your own FileWriter for staging and publication. */
  layerWithoutDependencies,
  /** Run Parquet queries and publish native writes using NodeFiles.layerWriter. */
  layer: layerWithoutDependencies.pipe(Layer.provide(NodeFiles.layerWriter)),
  /** Run Parquet queries without providing a writer. Native exports fail with ExportDenied. */
  layerReadOnly: Layer.effect(Frame.Executor, Effect.map(driver, backend => backend.make())),
} as const
