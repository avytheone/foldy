# owner

`@foldy/stats/adapter` · value

Символьный ключ идентичности готовой модели. Функция `codec` сравнивает кортежи по ссылке. Восстановите свойство при декодировании. Сериализация JSON не сохраняет символьные ключи.

```ts
import { owner } from "@foldy/stats/adapter"
```

## TypeScript

```ts
typeof owner
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { codec, owner, type Identity } from "@foldy/stats/adapter"

const identity: Identity<"lab/Count", 1> = ["lab/Count", 1]
type Model = { [owner]: typeof identity, n: number }
const Count = codec(identity, Schema.Number,
  (value: Model) => value.n,
  n => ({ [owner]: identity, n }),
)
const value = await Effect.runPromise(Schema.decodeUnknownEffect(Count)(4))
console.log(JSON.stringify([value[owner], value.n]))
```

Результат

```json
[["lab/Count",1],4]
```

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`Identity`](/foldy/ru/docs/reference/stats/adapter/Identity.md) · [`codec`](/foldy/ru/docs/reference/stats/adapter/codec.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L8)
