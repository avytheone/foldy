# Что пропустили при пересчёте?

У D в списке ноль экземпляров, а четыре экземпляра O нашлись при пересчёте. Две строки без кода остаются порознь.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/outer-reconciliation.ts
```

[frame/examples/outer-reconciliation.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/outer-reconciliation.ts)

```ts
import { Frame } from "@foldy/frame"
import { Effect } from "effect"

export interface Stock {
  readonly sku: string | null
  readonly units: number
}

// Each source promises one row per known SKU. Declare the names even on empty input.
export function reconcile<LE, LR, RE, RR>(list: Frame<Stock, LE, LR>, counts: Frame<Stock, RE, RR>) {
  const left = list.pipe(Frame.select($ => ({ sku: $.sku, listed: $.units })))
  const right = counts.pipe(Frame.select($ => ({ sku: $.sku, counted: $.units })))
  const listed = left.pipe(Frame.join(right, { on: ["sku"], how: "left", cardinality: "one-to-one" }))
  const extra = right.pipe(
    Frame.join(left, { on: ["sku"], how: "anti", cardinality: "one-to-one" }),
    Frame.select($ => ({ sku: $.sku, listed: Frame.literal(null), counted: $.counted })),
  )
  return Frame.concat(listed, extra)
}

// The two branches reuse both snapshots. No plan leaves the scopes.
export function compareOnce<LE, LR, RE, RR>(list: Frame<Stock, LE, LR>, counts: Frame<Stock, RE, RR>) {
  return Frame.withMaterialized(list, a =>
    Frame.withMaterialized(counts, b => Frame.collect(reconcile(a, b))))
}

if (import.meta.main) {
  const list = Frame.fromRows([{ sku: "R", units: 2 }, { sku: "D", units: 0 }, { sku: null, units: 7 }])
  const counts = Frame.fromRows([{ sku: "O", units: 4 }, { sku: "R", units: 1 }, { sku: null, units: 8 }])
  const program = compareOnce(list, counts).pipe(Effect.provide(Frame.local))
  console.log(JSON.stringify(await Effect.runPromise(program), null, 2))
}
```

Полное внешнее соединение сохраняет совпавшие пары и все строки без пары из обоих входов. Если ключ встречается только с одной стороны, в полях другой будут пропуски. Ноль означает, что при пересчёте ничего не нашли. Пропуск означает, что результат пересчёта неизвестен.

[Сверьте обе стороны инвентаризации](/foldy/ru/docs/outer-reconciliation.md)

## API в коде

[`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.join`](/foldy/ru/docs/reference/frame/Frame.join.md) · [`Frame.literal`](/foldy/ru/docs/reference/frame/Frame.literal.md) · [`Frame.concat`](/foldy/ru/docs/reference/frame/Frame.concat.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
