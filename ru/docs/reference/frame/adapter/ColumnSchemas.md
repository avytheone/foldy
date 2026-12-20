# ColumnSchemas

`@foldy/frame/adapter` · type

Соответствие имён обязательных столбцов схемам Effect. В объявлениях используются декодированные типы. Входные данные проверяет источник.

```ts
import type { ColumnSchemas } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type ColumnSchemas = Readonly<Record<string, Schema.Constraint>>;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Schema } from "effect"
import type { ColumnSchemas, RequiredColumns } from "@foldy/frame/adapter"

const fields = { n: Schema.NumberFromString } satisfies ColumnSchemas
const row: RequiredColumns<typeof fields> = { n: 3 }
console.log(JSON.stringify(row))
```

Результат

```json
{"n":3}
```

## См. также

- [Свой адаптер](/foldy/ru/docs/adapters.md)

[`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md) · [`Frame.Filter`](/foldy/ru/docs/reference/frame/Frame.Filter.md) · [`Stats.Ols`](/foldy/ru/docs/reference/stats/Stats.Ols-model.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L130)
