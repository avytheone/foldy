# Time.parseDate

`@foldy/frame` · function

Разбирает ровно `YYYY-MM-DD` с годом от 0001 до 9999. В строгом режиме несуществующий день, например 2026-02-30, даёт `invalid-date`.

```ts
import { Time } from "@foldy/frame"
```

```text
Time.parseDate($.date, { onInvalid: "null" })
```

Результат `Time.CalendarDate`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame, Time } from "@foldy/frame"

const rows = Frame.fromRows([{ day: "2024-02-29" }, { day: "2026-02-29" }])
const options = { onInvalid: "null" } satisfies Time.ParseOptions
const plan = rows.pipe(Frame.select($ => ({ day: Time.parseDate($.day, options) })))
const result: readonly { day: Time.CalendarDate | null }[] =
  await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
[{"day":"2024-02-29"},{"day":null}]
```

## Поведение

Пропуск даёт null. При локальном выполнении испорченная строка, включая пустую, по умолчанию вызывает ошибку. С `{ onInvalid: "null" }` даже для обязательного текста тип допускает null. Сохраните исходное поле, чтобы различать эти случаи. Polars поддерживает только явно выбранный мягкий режим.

## TypeScript

```ts
<A extends Input, P extends ExprPhase, M extends Mode = "fail">(value: Expr<A, P>, options?: ParseOptions<M>): Expr<Parsed<A, M, CalendarDate>, P>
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

[`Time.CalendarDate`](/foldy/ru/docs/reference/frame/Time.CalendarDate.md) · [`Time.ParseOptions`](/foldy/ru/docs/reference/frame/Time.ParseOptions.md) · [`Time.parseInstant`](/foldy/ru/docs/reference/frame/Time.parseInstant.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md) · [`Frame.ExprPhase`](/foldy/ru/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/ru/docs/reference/frame/Frame.Expr.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L23)
