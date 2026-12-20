# FieldReader

`@foldy/stats/adapter` · type

Структурный тип именованного поля с линзой и функцией чтения `F`. Передавайте результат `Frame.field`. Сигнатура `read` должна соответствовать входу вызывающего кода.

```ts
import type { FieldReader } from "@foldy/stats/adapter"
```

## TypeScript

```ts
interface FieldReader<F> {
    readonly name: string;
    readonly lens: {
        readonly get: (row: never) => unknown;
    };
    readonly read: F;
}
```

- [`FieldReader.name`](/foldy/ru/docs/reference/stats/adapter/FieldReader/#member-name) — Литеральное имя поля, по которому выводится минимальный тип входной строки.
- [`FieldReader.lens`](/foldy/ru/docs/reference/stats/adapter/FieldReader/#member-lens) — Тип результата геттера описывает декодированное значение. Сохраните конкретный `Frame.Field` для чтения записи через линзу.
- [`FieldReader.read`](/foldy/ru/docs/reference/stats/adapter/FieldReader/#member-read) — Конкретное поле предоставляет функцию выбора. Внутри запроса вызов на текущих столбцах создаёт выражение в нужной области.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { FieldReader, FieldRow, Focus, OlsFields } from "@foldy/stats/adapter"

const Row = Schema.Struct({ x: Schema.Number, y: Schema.Number })
const x = Frame.field(Row, "x") satisfies Focus<number>
const y = Frame.field(Row, "y") satisfies FieldReader<(fields: Frame.Fields<typeof Row.Type>) => Frame.Expr<number>>
type Input = FieldRow<typeof x | typeof y>
const options: OlsFields<typeof y, { size: typeof x }> = {
  response: y, predictors: { size: x },
}
const data = Frame.fromRows<Input>([
  { x: 1, y: 3 }, { x: 2, y: 4 }, { x: 3, y: 6 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols(options), Effect.provide(Frame.local),
))
console.log(JSON.stringify(fit.n))
```

Результат

```json
3
```

## См. также

- [Оптики и выборки](/foldy/ru/docs/optics.md)

[`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md) · [`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L12)
