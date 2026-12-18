# Разрешить статистику и запретить выгрузку

Архив возвращает квантиль. Предпросмотр даёт ExportDenied, попытка сделать снимок даёт UnsupportedOperation.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/executor-errors.ts
```

[frame/examples/executor-errors.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/executor-errors.ts)

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"

// This example models an archive API that offers quantiles and rejects raw exports.
const archive = Layer.effect(Frame.Executor, Frame.Executor.useSync(base => Frame.Executor.make({
  check: base.check,
  quantile: base.quantile,
  execute: () => Effect.fail(new Frame.ExportDenied({ message: "Receipts cannot leave the archive." })),
}))).pipe(Layer.provide(Frame.local))

const receipts = Frame.fromRows([{ cents: 1200 }, { cents: 1400 }])
const report = Effect.gen(function*() {
  yield* Frame.check(receipts)
  return yield* Effect.all({
    p90: Frame.quantile(Frame.series(receipts, $ => $.cents), 0.9, { method: "nearestRank", empty: "null" }),
    preview: Frame.preview(receipts, { rows: 1 }).pipe(Effect.result),
    snapshot: Frame.materialize(receipts).pipe(Effect.asVoid, Effect.result),
  })
})

console.log(JSON.stringify(await Effect.runPromise(report.pipe(Effect.scoped, Effect.provide(archive))), null, 2))
```

Адаптер связывает внешнюю систему с Foldy. Если система отдаёт строки, начните с источника. Если умеет выполнять план запроса, исполнитель позволит передать ей часть работы и забрать компактный результат.

[Свой адаптер](/foldy/ru/docs/adapters.md)

## API в коде

[`Frame.Executor`](/foldy/ru/docs/reference/frame/Frame.Executor.md) · [`Frame.Executor.make`](/foldy/ru/docs/reference/frame/Frame.Executor.make.md) · [`Frame.ExportDenied`](/foldy/ru/docs/reference/frame/Frame.ExportDenied.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md) · [`Frame.series`](/foldy/ru/docs/reference/frame/Frame.series.md) · [`Frame.preview`](/foldy/ru/docs/reference/frame/Frame.preview.md) · [`Frame.materialize`](/foldy/ru/docs/reference/frame/Frame.materialize.md)
