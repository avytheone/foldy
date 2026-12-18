# Сколько продали за ночь?

С последнего подсчёта у Relay стало на четыре экземпляра меньше. За вторник данных нет, изменение за один день неизвестно.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/window.ts
```

[frame/examples/window.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/window.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

// On Tuesday nobody counted Relay. Which days can we actually compare?
const counts = Frame.fromRows([
  { title: "Relay", day: 1, copies: 5 },
  { title: "Relay", day: 2, copies: null },
  { title: "Orbit", day: 2, copies: 4 },
  { title: "Relay", day: 3, copies: 1 },
  { title: "Orbit", day: 3, copies: 2 },
])

const compare = (input: typeof counts) => input.pipe(
  Frame.window({
    partitionBy: $ => [$.title],
    orderBy: $ => [$.day.asc()],
    derive: ($, w) => ({ prior: w.lag($.copies) }),
  }),
  Frame.where($ => $.day.eq(3)),
  Frame.select($ => ({ title: $.title, drop: $.prior.sub($.copies) })),
  Frame.orderBy($ => [$.title.asc()]),
  Frame.collect,
)

const report = Effect.all({
  previousEntry: compare(counts),
  previousCount: compare(counts.pipe(Frame.requireValues("copies"))),
})

console.log(JSON.stringify(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))), null, 2))
```

Окно позволяет при расчёте для каждой строки заглянуть в соседние и сохранить исходные строки. Чтобы узнать прирост, разделите наблюдения по объектам, упорядочьте по времени и проверьте, как давно был предыдущий замер.

[Оконные функции](/foldy/ru/docs/window.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.window`](/foldy/ru/docs/reference/frame/Frame.window.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.where`](/foldy/ru/docs/reference/frame/Frame.where.md) · [`expr.eq`](/foldy/ru/docs/reference/frame/expr.eq.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.requireValues`](/foldy/ru/docs/reference/frame/Frame.requireValues.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
