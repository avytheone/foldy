import type { APIRoute } from "astro"
import { base, github, markdownUrl, project } from "../docs/routes.ts"
import { byName, references } from "../docs/reference/catalog.ts"

export const GET: APIRoute = () => {
  const page = (path: string) => project.origin + markdownUrl("en", "docs/" + path)
  const symbol = (name: string) => "[" + name + "](" + project.origin + markdownUrl("en", byName.get(name)!.path) + ")"
  const root = project.origin + base
  const lines = [
    "# Foldy",
    "",
    "> Typed data queries, statistics and forecasts on TypeScript and Effect 4. Experimental, pre-release workspace.",
    "",
    "The @foldy libraries are not published to npm. Use the repository checkout, Bun and the pinned lockfile. Do not install an unrelated package named foldy. Run the following in a fresh directory.",
    "",
    "```sh",
    "git clone " + github + ".git",
    "cd foldy",
    "bun install --frozen-lockfile",
    "bun packages/frame/examples/shelf.ts",
    "```",
    "",
    "Expect Relay (1), then Orbit (2). Run a single-file example as `bun main.ts` from the repository root. Bun executes TypeScript without type checking. Run `bun run typecheck` for the workspace and `bun run check:examples` for the documentation programs. Relative imports in repository examples need their sibling files.",
    "",
    "For a file you add at the root, check it explicitly. The workspace config includes library, website and script sources.",
    "",
    "```sh",
    "node_modules/.bin/tsc --ignoreConfig --noEmit --target esnext --module preserve --moduleResolution bundler --strict --skipLibCheck --types node --allowImportingTsExtensions main.ts",
    "```",
    "",
    "[Homepage examples](" + root + "index.md) · [Примеры с главной](" + root + "ru/index.md) — four standalone programs covering a typed query, tail risk, regression and forecasting.",
    "",
    "## Find a contract",
    "",
    "- [API index](" + root + "api/index.json) — " + references.length + " canonical symbols. Match `name` case-sensitively or look through `aliases`. Resolve paths against this origin. Follow `markdown` for one self-contained contract or `ru` for Russian.",
    "- [Signatures, fields, imports and runnable examples](" + root + "api/signatures.json) — schema 1. Find a symbol by name, then read `examples[symbol.example]` for code and expected JSON. If present, `alternate.code` is another standalone program, using `alternate.style` (direct or pipe), with the same result. Skip signatures with `callable: false`. `access: typeof` is a type query only. For `access: instance` read the receiver type. Named fields have HTML anchors such as `#member-maxRows` on `Frame.CollectOptions`. Read `propertyNotes` for method semantics and settings. Literal defaults have `defaultValue`. For context-dependent defaults consult the text.",
    "- [Reference by module](" + page("reference") + ") — @foldy/frame, @foldy/io, @foldy/polars, @foldy/stats, @foldy/forecast and subpaths.",
    "- [Setup](" + page("start") + ") · [Concepts](" + page("concepts") + ") · [Task guides](" + page("guides") + ") · [Examples](" + page("examples") + ") · [Side B course](" + page("side-b") + ")",
    "- [Russian documentation](" + root + "ru/docs.md) · [Repository](" + github + ")",
    "",
    "HTML documents have a text/markdown alternate. Replace the final slash in a documentation URL with .md. Use the index for the exact path of each symbol. Do not lowercase names. For example, " + symbol("Stats.Ols") + " declares a class while " + symbol("Stats.ols") + " runs an analysis.",
    "",
    "## Compose a query",
    "",
    "- [Choose packages for a report](" + page("why-foldy") + "). Trace one number back through analysis, filtering and decoding. Keep the input revision as well as the plan.",
    "- [Think in frames](" + page("thinking-in-frames") + "). Import `{ Frame }` from `@foldy/frame` and `{ Effect }` from `effect`. " + symbol("Frame.fromRows") + " builds a plan. The `$` in a callback holds expressions. Write `$.ms.gt(5)`. Never branch on an expression with a JavaScript if.",
    "- " + symbol("Frame.derive") + " keeps existing columns. " + symbol("Frame.select") + " projects a new shape. Sibling expressions see the input. [Track the inferred types](" + page("type-inference") + ").",
    "- " + symbol("Frame.where") + " keeps true, drops false and unknown. " + symbol("Frame.requireValues") + " narrows missing fields. [Choose a null policy](" + page("missing-values") + ").",
    "- " + symbol("Frame.groupBy") + " needs " + symbol("Frame.summarize") + ". For a value at every input row use " + symbol("Frame.window") + ". For " + symbol("Frame.join") + " supply on, how and cardinality. A missing key never matches.",
    "- " + symbol("Frame.collect") + " returns an Effect. `await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))` reads an in-memory plan. For repeated reads of a changing source, finish work inside " + symbol("Frame.withMaterialized") + ".",
    "- [Read CSV](" + page("csv") + ") or [JSON Lines](" + page("io") + ") via @foldy/io. Paths need NodeFiles.layerFileSystem from @foldy/io/node. CSV cells are text. [Write a file](" + page("destinations") + ") with Frame.run and a destination.",
    "- [A complete file-to-file pipeline](" + page("csv-report") + ") — two CSV inputs, a checked lookup, nullable measurements, grouped counts and mean, JSONL publication and read-back with NodeFiles.layer.",
    "- [Native Parquet](" + page("polars") + ") uses Parquet.scan from @foldy/io with Polars.layerReadOnly. Supply Polars.layer for Frame.write. The Polars executor does not expose a Foldy row stream. [Large inputs](" + page("large-inputs") + ").",
    "- [Failures and remedies](" + page("troubleshooting") + ") — check the tag and rule or reason. Frame.check validates the plan without verifying actual keys. A collection limit fails on overflow. A preview returns a prefix.",
    "",
    "## Analyze and predict",
    "",
    "- [Describe a sample](" + page("describe-sample") + "). Stats operations project columns and compute in memory. Check n, dropped and maxRows. Field optics and selector callbacks are both supported. [Reuse typed queries](" + page("reuse-transform") + ").",
    "- [Fit and restore a model](" + page("fit-and-save") + "). Yield the class fit, encode and decode with its Fitted schema. A fitted OLS or GLM value builds a frame with model.predict(rows). PCA uses model.project(rows). Static predictions need the matching Current service.",
    "- [Evaluate a forecast](" + page("evaluate-forecast") + "). Fit one regular numeric series with unique times. Yield model.predict({ horizon }) to get a local frame, or model.total({ horizon }) to get a sum. Compare methods at identical cutoffs with " + symbol("Forecast.backtest") + ".",
  ]
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
