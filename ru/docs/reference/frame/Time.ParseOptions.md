# Time.ParseOptions

`@foldy/frame` · type

Определяет поведение при испорченном тексте. Пропущенная ячейка всегда остаётся пропуском.

```ts
import type { Time } from "@foldy/frame"
```

`Time.ParseOptions`

## TypeScript

```ts
interface ParseOptions<M extends Mode = Mode> {
    readonly onInvalid?: M;
}
```

- [`Time.ParseOptions.onInvalid`](/foldy/ru/docs/reference/frame/Time.ParseOptions/#member-onInvalid) — При испорченном тексте, включая пустую строку, разбор завершается ошибкой данных. Выберите `null`, чтобы сохранить строку с пропущенным результатом. Пропущенный вход всегда даёт null. По умолчанию `"fail"`.

### Типы из сигнатуры

```ts
type Mode = "fail" | "null";
```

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

## См. также

- [Выражения](/foldy/ru/docs/expressions.md)

[`Time.parseDate`](/foldy/ru/docs/reference/frame/Time.parseDate.md) · [`Time.parseInstant`](/foldy/ru/docs/reference/frame/Time.parseInstant.md) · [`Frame.DataViolation`](/foldy/ru/docs/reference/frame/Frame.DataViolation.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/time.ts#L14)
