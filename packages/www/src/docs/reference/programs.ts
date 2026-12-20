import { qualityPrograms } from "./quality.ts"
import { forecastPrograms } from "./forecast-programs.ts"
import { statsAdapterPrograms } from "./stats-adapter.ts"
import { modelApiPrograms } from "./model-api.ts"
import { regressionPrograms } from "./regression.ts"
import { testsPrograms } from "./tests.ts"
import { summariesPrograms } from "./summaries.ts"
import { statsCorePrograms } from "./stats-core.ts"
import { distributionPrograms } from "./distributions.ts"
import { parquetPrograms } from "./parquet.ts"
import { writerPrograms } from "./writer-programs.ts"
import { readerPrograms } from "./readers.ts"
import { frameAdapterPrograms } from "./frame-adapter-programs.ts"
import { executionPrograms } from "./execution-programs.ts"
import { frameTypePrograms } from "./frame-types.ts"
import { opticPrograms } from "./optics.ts"
import { combiningPrograms } from "./combining.ts"
import { rowPrograms } from "./rows.ts"
import { aggregatePrograms } from "./aggregates.ts"
import { expressionPrograms } from "./expressions.ts"
import { preparationPrograms } from "./preparation.ts"
import { withCallForms } from "./call-forms.ts"
import { example } from "./program.ts"
import { queryPrograms } from "./query-programs.ts"
export type { Program } from "./program.ts"

export const programs = [
  ...qualityPrograms,
  ...forecastPrograms,
  ...statsAdapterPrograms,
  ...modelApiPrograms,
  ...regressionPrograms,
  ...testsPrograms,
  ...summariesPrograms,
  ...statsCorePrograms,
  ...distributionPrograms,
  ...parquetPrograms,
  ...writerPrograms,
  ...readerPrograms,
  ...frameAdapterPrograms,
  ...executionPrograms,
  ...frameTypePrograms,
  ...opticPrograms,
  ...combiningPrograms,
  ...rowPrograms,
  ...aggregatePrograms,
  ...expressionPrograms,
  ...preparationPrograms,
  ...queryPrograms,

  example("Frame.JoinCardinality", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const left = Frame.fromRows([{ k: 1 }, { k: 1 }, { k: 2 }, { k: null }])
const right = Frame.fromRows([{ k: 1 }, { k: 1 }, { k: null }])
const cardinality: Frame.JoinCardinality = "many-to-many"
const read = Effect.gen(function*() {
  const kept = yield* left.pipe(Frame.join(right, { on: ["k"], how: "semi", cardinality }), Frame.collect)
  const missing = yield* Frame.collect(Frame.join(left, right, { on: ["k"], how: "anti", cardinality }))
  return { semi: kept.map(r => r.k), anti: missing.map(r => r.k) }
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))))`,
    { semi: [1, 1], anti: [2, null] }),

  example("Frame.join", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const left = Frame.fromRows([{ id: 1 }, { id: 2 }])
const right = Frame.fromRows([{ id: 1, city: "Lima" }])
const cardinality: Frame.JoinCardinality = "many-to-one"
const plan = left.pipe(Frame.join(right, {
  on: ["id"], how: "left", cardinality,
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
const rows = await Effect.runPromise(read)
console.log(JSON.stringify(rows))`, [{ id: 1, city: "Lima" }, { id: 2, city: null }]),

  example("Frame.collect Frame.CollectOptions Frame.OutputLimitExceeded", `import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ id: 1 }, { id: 2 }])
const read = (options: Frame.CollectOptions) =>
  Frame.collect(plan, options).pipe(
    Effect.catchTag("OutputLimitExceeded", (e: Frame.OutputLimitExceeded) =>
      Effect.succeed({ overflow: e.maxRows })),
  )
const both = Effect.all([read({ maxRows: 2 }), read({ maxRows: 1 })])
const results = await Effect.runPromise(
  both.pipe(Effect.provide(Frame.local)),
)
console.log(JSON.stringify(results))`, [[{ id: 1 }, { id: 2 }], { overflow: 1 }]),
].map(withCallForms)
