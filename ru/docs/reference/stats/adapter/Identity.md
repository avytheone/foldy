# Identity

`@foldy/stats/adapter` · type

Неизменяемый кортеж из непустого идентификатора и положительной безопасной целочисленной версии. Для привязки кодека к готовым значениям используйте тот же объект кортежа.

```ts
import type { Identity } from "@foldy/stats/adapter"
```

## TypeScript

```ts
type Identity<I extends string, V extends number> = readonly [
    id: I,
    version: V
];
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

[`declaration`](/foldy/ru/docs/reference/stats/adapter/declaration.md) · [`codec`](/foldy/ru/docs/reference/stats/adapter/codec.md) · [`owner`](/foldy/ru/docs/reference/stats/adapter/owner.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L7)
