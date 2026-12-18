import { example } from "./program.ts"

const localFailure = (names: string, query: string, output: string, expected: unknown) =>
  example(names, `import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }])
const failure = ` + query + `.pipe(
  Effect.flip,
  Effect.provide(Frame.local),
)
const error: Frame.Failure = await Effect.runPromise(failure)
console.log(JSON.stringify(` + output + `))`, expected)

export const executionPrograms = [
  example("Frame.explain Frame.PlanView Frame.PlanNodeView", `import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ x: 1 }]).pipe(Frame.limit(1))
const view: Frame.PlanView = Frame.explain(plan)
const steps = view.nodes.map((node: Frame.PlanNodeView) => node.kind)
console.log(JSON.stringify({ steps, root: view.root }))`, { steps: ["fromRows", "limit"], root: "n1" }),
  example("Frame.check", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
await Effect.runPromise(Frame.check(plan).pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify({ reads }))`, { reads: 0 }),
  example("Frame.preview Frame.PreviewOptions", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ n: 1 }, { n: 2 }])
const options: Frame.PreviewOptions = { rows: 1 }
const read = data.pipe(Frame.preview(options), Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`, [{ n: 1 }]),
  example("Frame.run", `import { Effect, Sink } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ n: 1 }, { n: 2 }])
const result = data.pipe(
  Frame.run(Sink.take<Frame.Row<typeof data>>(1)),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(result)))`, [{ n: 1 }]),
  example("Frame.materialize", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }])
const report = Effect.gen(function* () {
  const view = yield* Frame.materialize(data)
  return yield* Frame.collect(view)
})
const read = report.pipe(Effect.scoped, Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))`, [{ x: 1 }]),
  example("Frame.fileTarget Frame.Target", `import { Frame } from "@foldy/frame"

const target: Frame.Target = Frame.fileTarget("parquet", "out.parquet")
console.log(JSON.stringify(target))`, { kind: "file", format: "parquet", path: "out.parquet", mode: "create" }),
  example("Frame.Executor Frame.ExecutorService Frame.Executor.of", `import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const measured = Layer.effect(Frame.Executor,
  Frame.Executor.useSync((base: Frame.ExecutorService) => Frame.Executor.of({
    ...base,
    execute: (plan, output) =>
      base.execute(plan, output).pipe(Effect.tap(() =>
        Effect.sync(() => { reads++ }))),
  })),
).pipe(Layer.provide(Frame.local))

const read = Frame.collect(Frame.fromRows([{ x: 1 }]))
await Effect.runPromise(read.pipe(Effect.provide(measured)))
console.log(JSON.stringify({ reads }))`, { reads: 1 }),
  example("Frame.Executor.make Frame.ExportDenied", `import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"

const policy = Frame.Executor.make({
  check: () => Effect.void,
  execute: () => Effect.fail(new Frame.ExportDenied({ message: "private" })),
})
const read = Frame.collect(Frame.fromRows([{ x: 1 }])).pipe(
  Effect.flip,
  Effect.provide(Layer.succeed(Frame.Executor, policy)),
)
console.log(JSON.stringify((await Effect.runPromise(read))._tag))`, "ExportDenied"),
  localFailure("Frame.InvalidPlan", "Frame.check(data.pipe(Frame.limit(-1)))",
    "error instanceof Frame.InvalidPlan && error._tag", "InvalidPlan"),
  localFailure("Frame.DataViolation Frame.Failure",
    "Frame.collect(Frame.select(data, $ => ({ bad: $.x.div(0) })))",
    'error instanceof Frame.DataViolation ? error.rule : error._tag', "division-by-zero"),
  localFailure("Frame.UnsupportedOperation",
    'Frame.write(data, Frame.fileTarget("parquet", "out.parquet"))',
    'error instanceof Frame.UnsupportedOperation ? error.operation : error._tag', "frame.write"),
  example("Frame.ExpiredMaterialization", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ x: 1 }])
const check = Effect.gen(function* () {
  const expired = yield* Effect.scoped(Frame.materialize(plan))
  const error = yield* Effect.flip(Frame.collect(expired))
  return error instanceof Frame.ExpiredMaterialization && error._tag
})
const run = check.pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(run)))`, "ExpiredMaterialization"),
  example("Frame.write Frame.TargetExists Parquet.target Polars.layer", `import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const dir = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const input = join(dir, "in.parquet")
  const output = join(dir, "out.parquet")
  pl.DataFrame({ name: ["Ada"] }).writeParquet(input)
  const scan = (path: string) =>
    Parquet.scan<{ name: string }>(path, { name: true })
  const write = Frame.write(scan(input), Parquet.target(output))
  const test = Effect.gen(function* () {
    yield* write
    const rows = yield* Frame.collect(scan(output))
    const collision = yield* Effect.flip(write)
    return { rows, secondWrite: collision instanceof Frame.TargetExists && collision._tag }
  })
  const result = await Effect.runPromise(test.pipe(Effect.provide(Polars.layer)))
  console.log(JSON.stringify(result))
} finally {
  await rm(dir, { recursive: true })
}`, { rows: [{ name: "Ada" }], secondWrite: "TargetExists" }),
  example("Frame.ExecutionFailed", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"

const path = "package.json" // JSON ≠ Parquet
const file = Parquet.scan<{ x: number }>(path, { x: true })
const failure = Frame.collect(file).pipe(
  Effect.flip, Effect.provide(Polars.layerReadOnly),
)
const error = await Effect.runPromise(failure)
console.log(JSON.stringify(error instanceof Frame.ExecutionFailed && error._tag))`, "ExecutionFailed"),
]
