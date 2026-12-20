# codec

`@foldy/stats/adapter` · function

Связывает готовую модель со схемой хранения. Кодировщик извлекает переносимые параметры. Декодировщик восстанавливает локальные методы и добавляет исходный кортеж идентичности под ключом `owner`.

```ts
import { codec } from "@foldy/stats/adapter"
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

## Поведение

Для сохраняемых моделей включите в схему идентичность, проверки привязок и ограничения параметров. Ошибка `StatsError` при восстановлении становится ошибкой схемы. Другие исключения остаются дефектами.

## TypeScript

```ts
<I extends string, V extends number, M, W>(identity: Identity<I, V>, wire: Schema.Codec<W>, encode: (fit: M) => W, decode: (snapshot: W) => M): Schema.Codec<M, W>
```

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`owner`](/foldy/ru/docs/reference/stats/adapter/owner.md) · [`Identity`](/foldy/ru/docs/reference/stats/adapter/Identity.md) · [`fingerprint`](/foldy/ru/docs/reference/stats/adapter/fingerprint.md) · [`ModelDefinition`](/foldy/ru/docs/reference/stats/ModelDefinition.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L52)
