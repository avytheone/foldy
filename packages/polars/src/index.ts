import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import { external } from "@foldy/frame/adapter"
import { FileWriter } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

/** Declare columns in a trusted Parquet file. Values are assumed to match the supplied type. */
function scanParquet<A extends object>(path: string, columns: { readonly [K in keyof A]-?: true }) {
  return external<A>({ kind: "polars.parquet", location: path, columns: Object.keys(columns) })
}

/** Native destination for Frame.write. The result stays in Polars. */
function sinkParquet(path: string, options?: { readonly mode?: Frame.Target["mode"] }) {
  return Frame.fileTarget("parquet", path, options)
}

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
  /** Declare a trusted Parquet input. Its physical columns must match the supplied row type. */
  scanParquet,
  /** Create a native target for `Frame.write`. By default an existing path fails with TargetExists. */
  sinkParquet,
  /** Build a Polars executor with your own FileWriter for staging and publication. */
  layerWithoutDependencies,
  /** Run Parquet queries and publish native writes using NodeFiles.layerWriter. */
  layer: layerWithoutDependencies.pipe(Layer.provide(NodeFiles.layerWriter)),
  /** Run Parquet queries without providing a writer. Native exports fail with ExportDenied. */
  layerReadOnly: Layer.effect(Frame.Executor, Effect.map(driver, backend => backend.make())),
} as const
