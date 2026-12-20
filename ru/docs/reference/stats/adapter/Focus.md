# Focus

`@foldy/stats/adapter` · type

Ограничивает поле по типу значения, которое возвращает линза. Перегрузки используют этот тип для проверки совместимости ролей ещё до появления фрейма.

```ts
import type { Focus } from "@foldy/stats/adapter"
```

## TypeScript

```ts
interface Focus<V> extends FieldReader<(source: never) => unknown> {
    readonly lens: {
        readonly get: (row: never) => V;
    };
}
```

```ts
name: string
read: (source: never) => unknown
```

- [`Focus.name`](/foldy/ru/docs/reference/stats/adapter/Focus/#member-name) — Литеральное имя поля, по которому выводится минимальный тип входной строки.
- [`Focus.lens`](/foldy/ru/docs/reference/stats/adapter/Focus/#member-lens) — Тип результата геттера описывает декодированное значение. Сохраните конкретный `Frame.Field` для чтения записи через линзу.
- [`Focus.read`](/foldy/ru/docs/reference/stats/adapter/Focus/#member-read) — Конкретное поле предоставляет функцию выбора. Внутри запроса вызов на текущих столбцах создаёт выражение в нужной области.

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

[`FieldReader`](/foldy/ru/docs/reference/stats/adapter/FieldReader.md) · [`FieldRow`](/foldy/ru/docs/reference/stats/adapter/FieldRow.md) · [`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L40)
