# Какая доля продаж у участников клуба?

У Relay один из двух известных признаков членства равен true. Среди всех чеков та же продажа даёт только треть.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/groups.ts
```

[frame/examples/groups.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/groups.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

// One row per sale. A null means the register lost the member flag.
const sales = Frame.fromRows([
  { title: "Relay", member: true, units: 2 },
  { title: "Relay", member: null, units: 1 },
  { title: "Relay", member: false, units: 1 },
  { title: "Orbit", member: true, units: 2 },
])

export const byTitle = sales.pipe(
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({
    sales: Frame.count(),
    copies: Frame.sum($.units),
    amongKnown: Frame.share($.member),
    amongAll: Frame.ratio(Frame.countWhere($.member), Frame.count()),
  })),
  Frame.orderBy($ => [$.copies.desc(), $.title.asc()]),
)

if (import.meta.main) console.table(await Effect.runPromise(Frame.collect(byTitle).pipe(Effect.provide(Frame.local))))
```

Группа собирает строки с одинаковым ключом. Агрегат даёт по ним один ответ, например количество, сумму или среднее. Сначала решите, чему должна соответствовать одна строка результата.

[Группы и квантили](/foldy/ru/docs/aggregation.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.share`](/foldy/ru/docs/reference/frame/Frame.share.md) · [`Frame.ratio`](/foldy/ru/docs/reference/frame/Frame.ratio.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.desc`](/foldy/ru/docs/reference/frame/expr.desc.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
