# Fit, save and load a model

Train a print-time model once. Predict the duration of a new job using only the file and the model declaration. After [setup](/foldy/docs/start.md), save as `minutes.ts` and run `bun minutes.ts`. The sample uses a temporary directory that is removed on exit.

## Put a file between training and scoring

```ts
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { NodeFiles } from "@foldy/io/node"
import { Stats } from "@foldy/stats"

class Minutes extends Stats.Ols("printing/Minutes", {
  version: 1,
  requires: { pages: Schema.Number },
  trainOnly: { minutes: Schema.Number },
  response: $ => $.minutes,
  predictors: $ => ({ pages: $.pages }),
  as: "expected",
}) {}

const Json = Schema.fromJsonString(Minutes.Fitted)

const save = (path: string) => Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const history = Frame.fromRows([
    { pages: 10, minutes: 4 }, { pages: 20, minutes: 5 },
    { pages: 30, minutes: 9 }, { pages: 40, minutes: 10 },
  ])
  const model = yield* Minutes.fit(history)
  const text = yield* Schema.encodeEffect(Json)(model)
  yield* fs.writeFileString(path, text)
})

const score = (path: string) => Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const text = yield* fs.readFileString(path)
  const model = yield* Schema.decodeUnknownEffect(Json)(text)
  const queue = Frame.fromRows([{ job: "A", pages: 25 }])
  return yield* Frame.collect(model.predict(queue))
})

const run = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = join(yield* fs.makeTempDirectoryScoped(), "minutes.json")
  yield* save(path)
  return yield* score(path)
})
const services = Layer.merge(NodeFiles.layerFileSystem, Frame.local)
const rows = await Effect.runPromise(run.pipe(Effect.scoped, Effect.provide(services)))
console.log(JSON.stringify(rows))
```

```json
[{"job":"A","pages":25,"expected":7}]
```

`score` has no access to the four training rows. The restored line gives the [same seven-minute estimate](/foldy/docs/statistical-models.md) as the original fit. `model.predict` builds the query. `Frame.collect` reads the prediction.

For a persistent file, replace the temporary path with a fresh versioned path in a directory you control. Run `save` once. In the serving process, keep the same declaration and codec and run `score` alone. Load the model once per service lifetime with [a layer for Current](/foldy/docs/models.md) if many requests share it.

## Test an incompatible version

After saving the file, change the declaration to `version: 2` **only in the reader**. Decoding the previous fit should fail with `SchemaError`. Running both steps with version 2 would simply write a new fit.

- Use the schema `Minutes.Fitted`. A plain JSON representation of the runtime object cannot reconstruct its prediction behavior.
- Keep a unique model ID and change the version when feature units or meaning change. A compatible file cannot prove that a page count still means printed pages instead of sheets.
- Record the data revision, training interval and evaluation result next to the file. Verify a new version on held-out jobs before switching callers to it. Keep the previous file available for rollback.

A malformed declaration can throw while the class or its codec is created. A fit that lacks usable observations fails with `StatsError`. A read can fail at the filesystem or decoding step. Handle those failures separately so that selecting a bad file never silently starts retraining.

## API in this code

[`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`NodeFiles.layerFileSystem`](/foldy/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
