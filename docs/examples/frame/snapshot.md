# Get two consistent answers

Two independent reads disagree when a receipt arrives. Sharing a snapshot gives a matching list and total with one read.

[Setup](/foldy/docs/start.md). Run from the repository root.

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

A plan records the work to do. Running it twice may read the source twice. If a count and a list must agree, keep a snapshot of the rows and run both calculations on it. That consistency costs memory.

[Plans and snapshots](/foldy/docs/execution.md)

## API in this code

[`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
