# RequiredColumns

`@foldy/frame/adapter` · type

Выводит тип объекта с обязательными полями по `Type` каждой схемы из словаря. Схема с `null` даёт обязательное свойство с допустимым пропуском.

```ts
import type { RequiredColumns } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type RequiredColumns<C extends ColumnSchemas> = {
    readonly [K in keyof C]: C[K]["Type"];
};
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

[`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`Frame.Filter`](/foldy/ru/docs/reference/frame/Frame.Filter.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L131)
