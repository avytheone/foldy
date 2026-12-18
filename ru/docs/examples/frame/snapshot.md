# Согласовать два расчёта

Между двумя чтениями приходит чек, и сумма расходится со списком. Общий снимок даёт согласованные результаты за одно чтение.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/snapshot.ts
```

[frame/examples/snapshot.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/snapshot.ts)

```ts
import { Effect, Ref } from "effect"
import { Frame } from "@foldy/frame"

// A new receipt arrives between reads. Which total belongs with the receipt list?
export function day(shared: boolean) {
  return Effect.gen(function*() {
    const reads = yield* Ref.make(0)
    const till = Frame.fromEffect(Ref.updateAndGet(reads, n => n + 1).pipe(
      Effect.map(n => Array.from({ length: n }, (_, index) => ({ id: index + 1, units: 2 }))),
    ))
    const report = (sales: typeof till) => Effect.all({
      receipts: Frame.collect(sales),
      totals: sales.pipe(Frame.summarize($ => ({ units: Frame.sum($.units) })), Frame.collect),
    })
    const result = yield* (shared ? Frame.withMaterialized(till, report) : report(till))
    return { ...result, reads: yield* Ref.get(reads) }
  })
}

if (import.meta.main) {
  const demo = Effect.all({ independent: day(false), shared: day(true) })
  console.log(JSON.stringify(await Effect.runPromise(demo.pipe(Effect.provide(Frame.local))), null, 2))
}
```

План описывает, что сделать при запуске. Два запуска могут дважды прочитать источник. Если список и итог должны совпасть, сохраните снимок строк и выполните оба расчёта по нему. Для этого понадобится память.

[Планы и снимки](/foldy/ru/docs/execution.md)

## API в коде

[`Frame.fromEffect`](/foldy/ru/docs/reference/frame/Frame.fromEffect.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
