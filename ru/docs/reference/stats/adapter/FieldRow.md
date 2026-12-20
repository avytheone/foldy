# FieldRow

`@foldy/stats/adapter` · type

Преобразует объединение полей в единую требуемую форму строки. Литеральные имена становятся ключами, результаты линз — типами значений. Так анализ в конвейере выводит требования к входу по одним полям.

```ts
import type { FieldRow } from "@foldy/stats/adapter"
```

## TypeScript

```ts
type FieldRow<F> = Types.Simplify<Types.UnionToIntersection<F extends Focus<infer V> ? Readonly<Record<F["name"], V>> : never>> extends infer Row extends object ? Row : never;
```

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

[`Focus`](/foldy/ru/docs/reference/stats/adapter/Focus.md) · [`Frame.field`](/foldy/ru/docs/reference/frame/Frame.field.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L44)
