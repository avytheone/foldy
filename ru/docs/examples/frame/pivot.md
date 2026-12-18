# Разделить продажи по каналам

В каждом канале продано по две копии Relay. Orbit покупали только в магазине, для сайта подставлен ноль.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/pivot.ts
```

[frame/examples/pivot.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/pivot.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const sales = Frame.fromRows([
  { title: "Relay", channel: "shop", units: 1 },
  { title: "Orbit", channel: "shop", units: 2 },
  { title: "Relay", channel: "web", units: 2 },
  { title: "Relay", channel: "shop", units: 1 },
])

// Each title/channel pair must have at most one value before the pivot.
const sheet = sales.pipe(
  Frame.groupBy($ => ({ title: $.title, channel: $.channel })),
  Frame.summarize($ => ({ copies: Frame.sum($.units) })),
  Frame.pivot({ index: ["title"], columns: "channel", values: "copies", levels: ["shop", "web"], fill: 0 }),
  Frame.orderBy($ => [$.title.asc()]),
)
const chart = sheet.pipe(Frame.unpivot({ columns: ["shop", "web"], namesTo: "channel", valuesTo: "copies" }))
const views = Effect.all({ sheet: Frame.collect(sheet), chart: Frame.collect(chart) })

console.log(JSON.stringify(await Effect.runPromise(views.pipe(Effect.provide(Frame.local))), null, 2))
```

Разворот превращает значения одного поля в заголовки столбцов. Так удобнее сравнить категории рядом. Обратная операция возвращает каждую категорию в отдельную строку для графика или следующего расчёта.

[Разворот таблицы](/foldy/ru/docs/reshape.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/ru/docs/reference/frame/Frame.sum.md) · [`Frame.pivot`](/foldy/ru/docs/reference/frame/Frame.pivot.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.unpivot`](/foldy/ru/docs/reference/frame/Frame.unpivot.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
