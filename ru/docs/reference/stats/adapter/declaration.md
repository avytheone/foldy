# declaration

`@foldy/stats/adapter` · function

Создаёт версионируемый класс со статическими `fit`, `Fitted` и `Current`. Выберите отдельный вид и идентификатор. В ключ сервиса входят вид, идентификатор и версия.

```ts
import { declaration } from "@foldy/stats/adapter"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { declaration } from "@foldy/stats/adapter"

type Row = { x: number }
const Count = declaration<"lab/Count", 1, Row, number, number>(
  ["lab/Count", 1], "count", () => ({
    Fitted: Schema.Number,
    fit: data => Frame.collect(data).pipe(Effect.map(rows => rows.length)),
  }),
)
const data = Frame.fromRows([{ x: 2 }, { x: 4 }])
const read = Count.fit(data).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Результат

```json
2
```

## Поведение

Неверная идентичность синхронно выбрасывает исключение. Адаптер кеширует успешно подготовленные формулу и кодек. Каждый подбор заново читает свой фрейм. Подготовка при чтении `Fitted` может выбросить исключение. При обучении `StatsError` становится типизированной ошибкой.

## TypeScript

```ts
<I extends string, V extends number, A extends object, M, S>(identity: Identity<I, V>, kind: string, prepare: () => Prepared<A, M, S>): ModelDefinition<I, V, A, M, S>
```

### Типы из сигнатуры

```ts
interface Prepared<A extends object, M, S> extends Definition<A, M> {
    readonly Fitted: Schema.Codec<M, S>;
}
```

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`ModelDefinition`](/foldy/ru/docs/reference/stats/ModelDefinition.md) · [`Definition`](/foldy/ru/docs/reference/stats/adapter/Definition.md) · [`Identity`](/foldy/ru/docs/reference/stats/adapter/Identity.md) · [`codec`](/foldy/ru/docs/reference/stats/adapter/codec.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L31)
