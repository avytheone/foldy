# fingerprint

`@foldy/stats/adapter` · function

Вычисляет переносимую контрольную сумму имён полей, выражений признаков и при наличии отклика, экспозиции, порядка и конфигурации. Проверяются имена и структура выражений. Внутренности схем и единицы измерения приложения в эту проверку не входят.

```ts
import { fingerprint } from "@foldy/stats/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Schema } from "effect"
import { rowExpressionScope } from "@foldy/frame/adapter"
import { fingerprint } from "@foldy/stats/adapter"

const { scope, fields } = rowExpressionScope<{ x: number }>()
const formula = (factor: number) => fingerprint(
  { scope, entries: [["size", fields.x.mul(factor)]] },
  { x: Schema.Number }, {}, {},
)
console.log(JSON.stringify([formula(1) === formula(1), formula(1) === formula(2)]))
```

Результат

```json
[true,false]
```

## Поведение

Задайте непересекающиеся наборы входов и единую область выражений. Необъявленные поля, неверные ключи порядка или выражения за пределами допустимой строки дают `InvalidArgument`. Такая проверка не подтверждает подлинность снимка.

## TypeScript

```ts
({ scope, entries }: ScopedColumns, requires: ColumnSchemas, trainOnly: ColumnSchemas, extra: { readonly response?: Frame.Expr<unknown>; readonly exposure?: Frame.Expr<unknown> | undefined; readonly rowOrder?: readonly string[]; readonly configuration?: object; }): string
```

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`codec`](/foldy/ru/docs/reference/stats/adapter/codec.md) · [`declaration`](/foldy/ru/docs/reference/stats/adapter/declaration.md) · [`ScopedColumns`](/foldy/ru/docs/reference/frame/adapter/ScopedColumns.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L71)
