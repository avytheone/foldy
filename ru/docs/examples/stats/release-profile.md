# Сопоставить прослушивания и покупки

Первая компонента противопоставляет прослушивания в магазине заказам на сайте. Relay и Mono оказываются на разных концах оси.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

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

Метод главных компонент (PCA) пригодится, когда у каждого объекта десятки измерений, а вам хочется увидеть различия на одном графике. Метод ищет, по каким сочетаниям признаков объекты отличаются сильнее всего. Выберите первые две такие оси, и у каждого объекта появятся две координаты. Часть различий при этом может потеряться.

[Гистограммы, бутстреп и PCA](/foldy/ru/docs/resampling.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Stats.Pca`](/foldy/ru/docs/reference/stats/Stats.Pca-model.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.desc`](/foldy/ru/docs/reference/frame/expr.desc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
