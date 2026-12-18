# Compare listening and buying

The first component contrasts in-store plays and online orders. Relay and Mono land at opposite ends.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/release-profile.ts
```

[stats/examples/release-profile.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/release-profile.ts)

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// Do in-store listening sessions and web orders move together across releases?
const releases = Frame.fromRows([
  { title: "Orbit", listens: 16, orders: 4 },
  { title: "Dunes", listens: 4, orders: 7 },
  { title: "Relay", listens: 21, orders: 3 },
  { title: "Mono", listens: 7, orders: 8 },
])

export class Profile extends Stats.Pca("side-b/Profile", {
  version: 1,
  requires: { listens: Schema.Number, orders: Schema.Number },
  trainOnly: { title: Schema.String },
  columns: $ => ({ listens: $.listens, orders: $.orders }),
  rowOrder: ["title"],
  scale: { method: "z-score", ddof: 1 },
  axes: ["PC1"],
  orient: { rule: "first-significant-loading", tolerance: 1e-8 },
  onConstant: "reject",
}) {}

const report = Frame.withMaterialized(releases, snapshot => Effect.gen(function*() {
  const fit = yield* Profile.fit(snapshot)
  const scores = yield* snapshot.pipe(
    fit.project,
    Frame.select($ => ({ title: $.title, score: $.PC1 })),
    Frame.orderBy($ => [$.score.desc()]),
    Frame.collect,
  )
  return { loadings: fit.axes.PC1.loadings, scores }
}))

console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

Principal component analysis (PCA) gives you a few directions along which objects differ the most. Start with several numeric measurements per object. A score places one object along a direction. Look at which measurements move together before giving the direction a name.

[Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.Pca`](/foldy/docs/reference/stats/Stats.Pca-model.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.desc`](/foldy/docs/reference/frame/expr.desc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
