# Time.parseInstant

`@foldy/frame` · function

Разбирает метку времени ISO в миллисекунды Unix. В строгом режиме ошибка в тексте даёт `invalid-instant`.

```ts
import { Time } from "@foldy/frame"
```

```text
Time.parseInstant($.at)
Time.parseInstant($.at, { onInvalid: "null" })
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

Формат начинается с `YYYY-MM-DDTHH:mm:ss`, год от 0001 до 9999. Допустимы точка и 1–3 цифры. В конце обязательны `Z` или `±HH:mm`. Часы от 00 до 23, минуты и секунды от 00 до 59. Лишние знаки дробной части вызывают ошибку.

Пропуск даёт null. При локальном выполнении испорченная строка, включая пустую, по умолчанию вызывает ошибку. С `{ onInvalid: "null" }` даже для обязательного текста тип допускает null. Сохраните исходное поле, чтобы различать эти случаи. Polars поддерживает только явно выбранный мягкий режим.

## TypeScript

```ts
<A extends Input, P extends ExprPhase, M extends Mode = "fail">(value: Expr<A, P>, options?: ParseOptions<M>): Expr<Parsed<A, M, Instant>, P>
```

### Типы из сигнатуры

```ts
type Input = string | null | undefined;
```

```ts
type Mode = "fail" | "null";
```

```ts
type Parsed<A, M, B> = Mapped<A, B> | (M extends "null" ? null : never);
```

```ts
type Mapped<A, B> = A extends Missing ? null : B;
```

```ts
type Missing = null | undefined;
```

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

- [Можно ли загрузить каталог?](/foldy/ru/docs/examples/quality/catalog.md)
- [Какая цена действовала на кассе?](/foldy/ru/docs/examples/quality/prices-at-sale.md)
- [На какой день пришлась поправка?](/foldy/ru/docs/examples/frame/preparation.md)

[`Time.Instant`](/foldy/ru/docs/reference/frame/Time.Instant.md) · [`Time.ParseOptions`](/foldy/ru/docs/reference/frame/Time.ParseOptions.md) · [`Time.localDate`](/foldy/ru/docs/reference/frame/Time.localDate.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L31)
