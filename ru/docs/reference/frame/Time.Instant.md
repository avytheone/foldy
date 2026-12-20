# Time.Instant

`@foldy/frame` · type

Маркированное число целых миллисекунд от 1970-01-01T00:00:00Z. Для более ранних моментов оно отрицательно.

```ts
import type { Time } from "@foldy/frame"
```

`Time.Instant`

## TypeScript

```ts
type Instant = Brand.Branded<number, "@foldy/frame/Instant">;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame, Time } from "@foldy/frame"

const rows = Frame.fromRows([{ at: "2026-03-01T21:00:00Z" }])
const zone: Time.LocalDateOptions = { timeZone: "Europe/Moscow" }
const plan = rows.pipe(Frame.select($ => {
  const instant: Frame.Expr<Time.Instant> = Time.parseInstant($.at)
  return { instant, day: Time.localDate(instant, zone) }
}))
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

Результат

```json
[{"instant":1772398800000,"day":"2026-03-02"}]
```

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)

[`Time.parseInstant`](/foldy/ru/docs/reference/frame/Time.parseInstant.md) · [`Time.localDate`](/foldy/ru/docs/reference/frame/Time.localDate.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L8)
