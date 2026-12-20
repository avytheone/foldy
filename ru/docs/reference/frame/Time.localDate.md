# Time.localDate

`@foldy/frame` · function

Определяет григорианскую дату момента в выбранной зоне. Пропущенный момент даёт null.

```ts
import { Time } from "@foldy/frame"
```

```text
Time.localDate($.instant, { timeZone: "Europe/Moscow" })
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

## Поведение

При неверной зоне `Frame.check` даёт `InvalidPlan`. Местный год вне 0001–9999 даёт `local-date-range`. Polars отдельно проверяет диапазон и поддерживает выражения строк. Для сводки добавьте следующую проекцию. Версии баз часовых поясов могут отличаться.

## TypeScript

```ts
<A extends Instant | null | undefined, P extends ExprPhase>(value: Expr<A, P>, options: LocalDateOptions): Expr<Mapped<A, CalendarDate>, P>
```

### Типы из сигнатуры

```ts
type Mapped<A, B> = A extends Missing ? null : B;
```

```ts
type Missing = null | undefined;
```

## Диагностика

- [`local-date-range`](/foldy/ru/docs/troubleshooting/#local-date-range) — В выбранном часовом поясе год вышел за пределы 0001–9999. Проверьте исходный момент и зону.

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [На какой день пришлась поправка?](/foldy/ru/docs/examples/frame/preparation.md)

[`Time.Instant`](/foldy/ru/docs/reference/frame/Time.Instant.md) · [`Time.CalendarDate`](/foldy/ru/docs/reference/frame/Time.CalendarDate.md) · [`Time.LocalDateOptions`](/foldy/ru/docs/reference/frame/Time.LocalDateOptions.md) · [`Time.parseInstant`](/foldy/ru/docs/reference/frame/Time.parseInstant.md) · [`Frame.check`](/foldy/ru/docs/reference/frame/Frame.check.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L39)
