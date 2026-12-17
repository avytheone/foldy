import type { APIRoute } from "astro"
import { book } from "../docs/content.ts"
import { examples } from "../docs/examples.ts"
import { github, project, sections, url } from "../docs/routes.ts"

export const GET: APIRoute = () => {
  const chapters = book("en")
  const docs = (path: string) => project.origin + url("en", path)
  const raw = "https://raw.githubusercontent.com/" + project.repo + "/main/packages/"
  const lines = [
    "# " + project.tagline,
    "",
    "> " + project.description.en,
    "> Typed. Composable. Reproducible. Reactive.",
    "",
    project.stability.en,
    project.release.en,
    "",
    'With TypeScript and Effect 4, use `import { Frame } from "@foldy/frame"` for all query operations and types.',
    "Build lazy queries with Frame.where, Frame.derive and Frame.select. Follow Frame.groupBy with Frame.summarize and aggregates such as Frame.sum. Run Frame.collect with an executor (Frame.local for arrays, effects and streams).",
    'Use `import { Selection } from "@foldy/frame/selection"` for standalone rules. With Offer = Schema.Struct(fields).pipe(Selection.withOptics), Offer.optic("price") and Offer.optic($ => $.price) return a typed field. Frame.field also accepts a plain struct.',
    "Use Selection.where(Offer, predicate).select(price) to choose one field on matching rows. Frame.select(choice) reads it. Frame.update(choice, change) retains all other cells. Selection.slice and Selection.takeAt support positional reads. Use field.read in selectors and field.lens with Frame.vary for in-memory scenarios.",
    'Use `import { Parquet } from "@foldy/io"` for trusted local files. `Parquet.scan<Row>(path, columns)` declares a `file.parquet` source. Provide Polars.layerReadOnly to read or Polars.layer for `Frame.write(plan, Parquet.target(output))`.',
    "Pass field optics directly to Stats.describe(price), Stats.correlation({ x: price, y: copies }) and named maps such as predictors: { price }. Use Frame.select(selection) before analysis. Existing selectors and field.read are supported.",
    "Declare models with Stats.Ols, Stats.Glm or Stats.Pca. Sales.fit(history) returns a fitted value in Effect. Use model.predict(rows) directly or provide Sales.Current for Sales.predict(rows). PCA uses project.",
    "Forecast.series({ requires: Sale.fields, time: day, value: copies }) and all nine forecast constructors accept numeric field optics, selectors or a mix. Use Frame.select before training to set a cutoff. Keep time keys unique and evenly spaced.",
    "",
    `- [Repository and local setup](${github})`,
    `- [The Side B course and method chooser](${docs("docs/side-b")}) — Side B is a fictional record shop. The guides introduce each method with a separate everyday example before applying it to the shop.`,
    `- [Russian guides](${project.origin + url("ru", "docs")})`,
    "",
    "## Packages and integrations",
    "",
    `- [@foldy/frame](${docs("docs/api")}#Frame.fromRows) — typed queries, expressions, joins, groups, windows, streaming and snapshots.`,
    `- [@foldy/io](${docs("docs/api")}#Source.csv) — CSV and JSON Lines with Effect Schema, byte streams, [Parquet scans](${docs("docs/api")}#Parquet.scan) and [write targets](${docs("docs/api")}#Parquet.target).`,
    `- [@foldy/polars](${docs("docs/api")}#Polars.layer) — native executor for Parquet queries and writes.`,
    `- [@foldy/stats](${docs("docs/stats-api")}) — distributions, statistical tests, correlations, bootstrap, regression, diagnostics and PCA.`,
    `- [@foldy/forecast](${docs("docs/forecast-api")}) — regular time series, benchmarks, additive smoothing, ARIMA and rolling-origin backtests. Demand.fit(history) trains a declaration. Use model.predict({ horizon: 7 }) for a local frame or model.total({ horizon: 7 }) for a sum with its own interval.`,
    `- [Effect Atom and Reactivity](${docs("docs/api")}#Atom.runtime) — update a query or prediction when inputs change or a write succeeds.`,
  ]
  for (const [section, title] of Object.entries(sections)) {
    lines.push("", "## " + title.en, "")
    for (const chapter of chapters.filter(c => c.section === section)) {
      lines.push(`- [${chapter.title}](${docs(chapter.path)}) ([Markdown](${raw + chapter.source}))`)
    }
  }
  lines.push("", "## Runnable TypeScript examples", "")
  for (const example of examples) {
    lines.push(`- [${example.title.en}](${docs(example.path)}) ([${example.file}](${raw + example.file}))`)
  }
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
