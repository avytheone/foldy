# Разделить гонорар на семерых

В обычном режиме после умножения на семь остаётся крошечная разница. В рациональном режиме расхождений нет.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/royalties.ts
```

[frame/examples/royalties.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/royalties.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

// A contract pays one seventh of the sale price. Is any fraction left after seven shares?
const invoices = Frame.fromRows([{ title: "Relay", cents: 1004 }])
const residual = (input: typeof invoices) => input.pipe(
  Frame.derive($ => ({ share: $.cents.div(7) })),
  Frame.derive($ => ({ remainder: $.cents.sub($.share.mul(7)) })),
  Frame.where($ => $.remainder.eq(0).eq(false)),
  Frame.collect,
)

const exact = invoices.pipe(Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }))
const audit = Effect.all({ binary: residual(invoices), rational: residual(exact) })
console.log(JSON.stringify(await Effect.runPromise(audit.pipe(Effect.provide(Frame.local))), null, 2))
```

Мелкие погрешности накапливаются по строкам. Выберите минимальную единицу учёта, сохраняйте точные значения до нужного шага и проверьте правило округления. Округление каждой позиции и округление итога могут дать разные суммы.

[Арифметика и точность](/foldy/ru/docs/arithmetic.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`expr.div`](/foldy/ru/docs/reference/frame/expr.div.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`expr.mul`](/foldy/ru/docs/reference/frame/expr.mul.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.withArithmetic`](/foldy/ru/docs/reference/frame/Frame.withArithmetic.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
