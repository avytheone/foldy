# На какой день пришлась поправка?

Две поправки с разницей в минуту попадают в разные московские дни. Испорченная метка времени остаётся видна.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/preparation.ts
```

[frame/examples/preparation.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/preparation.ts)

```ts
import { Effect } from "effect"
import { Frame, Num, Text, Time } from "@foldy/frame"

const adjustments = Frame.fromRows([
  { sku: " rl-7 ", delta: -2, at: "2026-03-01T20:59:00Z" },
  { sku: "RL-7", delta: 0, at: "2026-03-01T21:00:00Z" },
  { sku: "orb", delta: null, at: "2026-02-30T12:00:00Z" },
])
const plan = adjustments.pipe(
  Frame.derive($ => ({ instant: Time.parseInstant($.at, { onInvalid: "null" }) })),
  Frame.select($ => ({
    sku: Text.upper(Text.trim($.sku)),
    magnitude: Num.abs($.delta),
    day: Time.localDate($.instant, { timeZone: "Europe/Moscow" }),
    invalidAt: $.at.isNotNull().and($.instant.isNull()),
  })),
)
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

Прибор передаёт время в UTC. В отчёте нужны измерения за московские сутки. Сохраним исходный текст, чтобы отличить невозможную дату от пропущенного измерения.

[Выражения](/foldy/ru/docs/expressions.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`Time.parseInstant`](/foldy/ru/docs/reference/frame/Time.parseInstant.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Text.upper`](/foldy/ru/docs/reference/frame/Text.upper.md) · [`Text.trim`](/foldy/ru/docs/reference/frame/Text.trim.md) · [`Num.abs`](/foldy/ru/docs/reference/frame/Num.abs.md) · [`Time.localDate`](/foldy/ru/docs/reference/frame/Time.localDate.md) · [`expr.isNotNull`](/foldy/ru/docs/reference/frame/expr.isNotNull.md) · [`expr.and`](/foldy/ru/docs/reference/frame/expr.and.md) · [`expr.isNull`](/foldy/ru/docs/reference/frame/expr.isNull.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
